import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase } from '../src/db.js';
import { buildApp } from '../src/app.js';

test('producer → review → buyer → order, with tenant access and state checks', async () => {
  const db = await createDatabase(true);
  const app = await buildApp(db, { demo: true });
  const call = async (actor: string, method: string, url: string, payload?: unknown) => {
    const r = await app.inject({ method, url, headers: { 'x-demo-actor': actor }, payload } as any) as unknown as { statusCode: number; json: () => any };
    return { code: r.statusCode, data: r.json() };
  };
  try {
    const created = await call('producer','POST','/v1/lots',{
      organisationId:'producer', siteId:'jaipur', material:'Cardboard',
      description:'Clean, dry corrugated production offcuts for review.',
      quantityKg:800, pricePerKg:10, condition:'Dry and sorted'
    });
    assert.equal(created.code,200);
    const lotId = created.data.id;
    assert.equal((await call('buyer','GET',`/v1/lots/${lotId}`)).code,403);
    assert.equal((await call('producer','POST',`/v1/lots/${lotId}/submit`)).data.status,'submitted');
    assert.equal((await call('buyer','POST',`/v1/lots/${lotId}/review`,{decision:'published',reason:'Documents checked'})).code,403);
    assert.equal((await call('reviewer','POST',`/v1/lots/${lotId}/review`,{decision:'published',reason:'Sample reviewed'})).data.status,'published');
    assert.equal((await call('buyer','GET','/v1/lots?material=Cardboard')).code,200);
    const inquiry = await call('buyer','POST',`/v1/lots/${lotId}/inquiries`,{buyerId:'buyer',quantityKg:600,message:'Requesting a sample and available pickup date.'});
    assert.equal(inquiry.code,200);
    assert.equal((await call('buyer','POST',`/v1/inquiries/${inquiry.data.id}/accept`)).code,403);
    const order = await call('producer','POST',`/v1/inquiries/${inquiry.data.id}/accept`);
    assert.equal(order.code,200);
    const afterReservation = await call('buyer','GET',`/v1/lots/${lotId}`);
    assert.equal(afterReservation.data.availableKg,200);
    assert.equal(afterReservation.data.status,'published');
    const secondBuyer = await call('buyer','POST','/v1/organisations',{name:'Another Paper Buyer'});
    assert.equal(secondBuyer.code,200);
    const overbook = await call('buyer','POST',`/v1/lots/${lotId}/inquiries`,{buyerId:secondBuyer.data.id,quantityKg:250,message:'We would like all available remaining material.'});
    assert.equal(overbook.code,400);
    const finalInquiry = await call('buyer','POST',`/v1/lots/${lotId}/inquiries`,{buyerId:secondBuyer.data.id,quantityKg:200,message:'We can accept exactly the remaining quantity.'});
    assert.equal(finalInquiry.code,200);
    assert.equal((await call('producer','POST',`/v1/inquiries/${finalInquiry.data.id}/accept`)).code,200);
    assert.equal((await call('buyer','GET',`/v1/lots/${lotId}`)).code,403);
    assert.equal((await call('producer','POST',`/v1/inquiries/${inquiry.data.id}/accept`)).code,409);
    const event = (actor: string, event: string) => call(actor,'POST',`/v1/orders/${order.data.id}/events`,{event,note:'Event evidence recorded during demo.'});
    assert.equal((await event('producer','picked_up')).code,409);
    assert.equal((await event('reviewer','checks_approved')).data.status,'ready_for_pickup');
    assert.equal((await event('producer','picked_up')).data.status,'in_transit');
    assert.equal((await event('producer','delivered')).data.status,'delivered');
    assert.equal((await event('buyer','accepted')).data.status,'closed');
    assert.equal((await call('buyer','GET','/v1/ledger?organisationId=producer')).code,403);
    assert.equal((await call('producer','GET','/v1/ledger?organisationId=producer')).data.closedExchangeKg,600);
  } finally { await app.close(); await db.end(); }
});
