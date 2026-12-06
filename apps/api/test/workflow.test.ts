import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase } from '../src/db/index.js';
import { buildApp } from '../src/app.js';

test('producer → review → buyer → order, with tenant access, org verification and state checks', async () => {
  const db = await createDatabase(true);
  const app = await buildApp(db, { demo: true });
  const call = async (actor: string, method: string, url: string, payload?: unknown) => {
    const r = (await app.inject({
      method,
      url,
      headers: { 'x-demo-actor': actor },
      payload,
    } as any)) as unknown as { statusCode: number; json: () => any };
    return { code: r.statusCode, data: r.json() };
  };

  try {
    const created = await call('producer', 'POST', '/v1/lots', {
      organisationId: 'producer',
      siteId: 'jaipur',
      categorySlug: 'corrugated-cardboard',
      material: 'Cardboard',
      origin: 'Box conversion line',
      description: 'Clean, dry corrugated production offcuts for review.',
      measurementBasis: 'measured',
      quantity: 800,
      unit: 'kg',
      minQuantityKg: 100,
      pricePerKg: 10,
      condition: 'Dry and sorted',
    });
    assert.equal(created.code, 200);
    const lotId = created.data.id;

    // Buyer cannot view unpublished draft
    assert.equal((await call('buyer', 'GET', `/v1/lots/${lotId}`)).code, 403);

    // Producer submits lot; only reviewer can publish
    assert.equal((await call('producer', 'POST', `/v1/lots/${lotId}/submit`)).data.status, 'submitted');
    assert.equal(
      (await call('buyer', 'POST', `/v1/lots/${lotId}/review`, { decision: 'published', reason: 'Documents checked' }))
        .code,
      403
    );
    assert.equal(
      (await call('reviewer', 'POST', `/v1/lots/${lotId}/review`, { decision: 'published', reason: 'Sample reviewed' }))
        .data.status,
      'published'
    );

    // Buyer discovers lot
    const search = await call('buyer', 'GET', '/v1/lots?material=Cardboard&location=Jaipur');
    assert.equal(search.code, 200);
    assert.ok(search.data.items.some((item: any) => item.id === lotId));

    // Buyer submits inquiry for 600 kg (partial)
    const inquiry = await call('buyer', 'POST', `/v1/lots/${lotId}/inquiries`, {
      buyerId: 'buyer',
      quantityKg: 600,
      message: 'Requesting a sample and available pickup date.',
    });
    assert.equal(inquiry.code, 200);

    // Buyer cannot accept own inquiry; producer accepts
    assert.equal((await call('buyer', 'POST', `/v1/inquiries/${inquiry.data.id}/accept`)).code, 403);
    const order = await call('producer', 'POST', `/v1/inquiries/${inquiry.data.id}/accept`);
    assert.equal(order.code, 200);

    // Remaining 200 kg stays published
    const afterReservation = await call('buyer', 'GET', `/v1/lots/${lotId}`);
    assert.equal(afterReservation.data.availableKg, 200);
    assert.equal(afterReservation.data.status, 'published');

    // Second buyer creates a new org (unverified -> blocked until reviewer verifies)
    const secondBuyer = await call('buyer', 'POST', '/v1/organisations', { name: 'Another Paper Buyer' });
    assert.equal(secondBuyer.code, 200);
    assert.equal(secondBuyer.data.status, 'unverified');

    const unverifiedInquiry = await call('buyer', 'POST', `/v1/lots/${lotId}/inquiries`, {
      buyerId: secondBuyer.data.id,
      quantityKg: 200,
      message: 'Attempting inquiry before organisation verification.',
    });
    assert.equal(unverifiedInquiry.code, 403);

    // Verify second buyer org
    const verifiedOrg = await call('reviewer', 'POST', `/v1/organisations/${secondBuyer.data.id}/review`, {
      decision: 'verified',
      reason: 'Illustrative pilot verification approved for second buyer.',
    });
    assert.equal(verifiedOrg.code, 200);
    assert.equal(verifiedOrg.data.status, 'verified');

    // Overbook fails with 400
    const overbook = await call('buyer', 'POST', `/v1/lots/${lotId}/inquiries`, {
      buyerId: secondBuyer.data.id,
      quantityKg: 250,
      message: 'We would like all available remaining material.',
    });
    assert.equal(overbook.code, 400);

    // Exact remaining 200 kg succeeds and moves lot to reserved
    const finalInquiry = await call('buyer', 'POST', `/v1/lots/${lotId}/inquiries`, {
      buyerId: secondBuyer.data.id,
      quantityKg: 200,
      message: 'We can accept exactly the remaining quantity.',
    });
    assert.equal(finalInquiry.code, 200);
    assert.equal((await call('producer', 'POST', `/v1/inquiries/${finalInquiry.data.id}/accept`)).code, 200);

    // Reserved lot is no longer publicly discoverable
    assert.equal((await call('buyer', 'GET', `/v1/lots/${lotId}`)).code, 403);
    // Duplicate acceptance returns 409
    assert.equal((await call('producer', 'POST', `/v1/inquiries/${inquiry.data.id}/accept`)).code, 409);

    const event = (actor: string, ev: string, extra?: Record<string, unknown>) =>
      call(actor, 'POST', `/v1/orders/${order.data.id}/events`, {
        event: ev,
        note: 'Event evidence recorded during demo.',
        ...extra,
      });

    // Cannot pick up before documentation gate
    assert.equal((await event('producer', 'picked_up')).code, 409);
    assert.equal((await event('reviewer', 'checks_approved')).data.status, 'ready_for_pickup');
    assert.equal((await event('producer', 'picked_up', { challanRef: 'CH-DEMO-01' })).data.status, 'in_transit');
    assert.equal((await event('producer', 'delivered')).data.status, 'delivered');
    assert.equal((await event('buyer', 'accepted')).data.status, 'closed');

    // Cross-tenant ledger read denied; producer ledger shows exact 600 kg closed
    assert.equal((await call('buyer', 'GET', '/v1/ledger?organisationId=producer')).code, 403);
    const ledger = await call('producer', 'GET', '/v1/ledger?organisationId=producer');
    assert.equal(ledger.code, 200);
    assert.equal(ledger.data.closedExchangeKg, 600);
    assert.equal(ledger.data.summary.allocatedKg, 800);
    assert.equal(ledger.data.summary.acceptedKg, 600);
  } finally {
    await app.close();
    await db.end();
  }
});
