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
    const ledgerBefore = await call('producer', 'GET', '/v1/ledger?organisationId=producer');
    assert.equal(ledgerBefore.code, 200);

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

    assert.equal((await call('buyer', 'GET', `/v1/lots/${lotId}`)).code, 403);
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

    const search = await call('buyer', 'GET', '/v1/lots?material=Cardboard&location=Jaipur');
    assert.equal(search.code, 200);
    assert.ok(search.data.items.some((item: any) => item.id === lotId));

    const inquiry = await call('buyer', 'POST', `/v1/lots/${lotId}/inquiries`, {
      buyerId: 'buyer',
      quantityKg: 600,
      message: 'Requesting a sample and available pickup date.',
    });
    assert.equal(inquiry.code, 200);

    assert.equal((await call('buyer', 'POST', `/v1/inquiries/${inquiry.data.id}/accept`)).code, 403);
    const order = await call('producer', 'POST', `/v1/inquiries/${inquiry.data.id}/accept`);
    assert.equal(order.code, 200);

    const afterReservation = await call('buyer', 'GET', `/v1/lots/${lotId}`);
    assert.equal(afterReservation.data.availableKg, 200);
    assert.equal(afterReservation.data.status, 'published');

    const secondBuyer = await call('buyer', 'POST', '/v1/organisations', { name: 'Another Paper Buyer' });
    assert.equal(secondBuyer.code, 200);
    assert.equal(secondBuyer.data.status, 'unverified');

    const unverifiedInquiry = await call('buyer', 'POST', `/v1/lots/${lotId}/inquiries`, {
      buyerId: secondBuyer.data.id,
      quantityKg: 200,
      message: 'Attempting inquiry before organisation verification.',
    });
    assert.equal(unverifiedInquiry.code, 403);

    const verifiedOrg = await call('reviewer', 'POST', `/v1/organisations/${secondBuyer.data.id}/review`, {
      decision: 'verified',
      reason: 'Illustrative pilot verification approved for second buyer.',
    });
    assert.equal(verifiedOrg.code, 200);
    assert.equal(verifiedOrg.data.status, 'verified');

    const overbook = await call('buyer', 'POST', `/v1/lots/${lotId}/inquiries`, {
      buyerId: secondBuyer.data.id,
      quantityKg: 250,
      message: 'We would like all available remaining material.',
    });
    assert.equal(overbook.code, 400);

    const finalInquiry = await call('buyer', 'POST', `/v1/lots/${lotId}/inquiries`, {
      buyerId: secondBuyer.data.id,
      quantityKg: 200,
      message: 'We can accept exactly the remaining quantity.',
    });
    assert.equal(finalInquiry.code, 200);
    assert.equal((await call('producer', 'POST', `/v1/inquiries/${finalInquiry.data.id}/accept`)).code, 200);

    assert.equal((await call('buyer', 'GET', `/v1/lots/${lotId}`)).code, 403);
    assert.equal((await call('producer', 'POST', `/v1/inquiries/${inquiry.data.id}/accept`)).code, 409);

    const event = (actor: string, ev: string, extra?: Record<string, unknown>) =>
      call(actor, 'POST', `/v1/orders/${order.data.id}/events`, {
        event: ev,
        note: 'Event evidence recorded during demo.',
        ...extra,
      });

    assert.equal((await event('producer', 'picked_up')).code, 409);
    assert.equal((await event('reviewer', 'checks_approved')).data.status, 'ready_for_pickup');
    assert.equal((await event('producer', 'picked_up', { challanRef: 'CH-DEMO-01' })).data.status, 'in_transit');
    assert.equal((await event('producer', 'delivered')).data.status, 'delivered');
    assert.equal((await event('buyer', 'accepted')).data.status, 'closed');

    assert.equal((await call('buyer', 'GET', '/v1/ledger?organisationId=producer')).code, 403);
    const ledger = await call('producer', 'GET', '/v1/ledger?organisationId=producer');
    assert.equal(ledger.code, 200);
    assert.equal(ledger.data.closedExchangeKg - ledgerBefore.data.closedExchangeKg, 600);
    assert.equal(ledger.data.summary.allocatedKg - ledgerBefore.data.summary.allocatedKg, 800);
    assert.equal(ledger.data.summary.acceptedKg - ledgerBefore.data.summary.acceptedKg, 600);
  } finally {
    await app.close();
    await db.end();
  }
});

test('streamlined single-step submitNow, unified q search, dashboard summary, and optional inquiry/order notes', async () => {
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
    const ledgerBefore = await call('producer', 'GET', '/v1/ledger?organisationId=producer');
    assert.equal(ledgerBefore.code, 200);

    const created = await call('producer', 'POST', '/v1/lots', {
      organisationId: 'producer',
      siteId: 'bhiwadi',
      categorySlug: 'steel-offcuts',
      material: 'MS Sheet Offcuts',
      quantity: 2,
      unit: 'tonnes',
      pricePerKg: 38,
      condition: 'Clean dry sheets',
      submitNow: true,
      evidence: {
        title: 'Gate scale slip',
        fileName: 'scale-slip.pdf',
        mimeType: 'application/pdf',
      },
    });
    assert.equal(created.code, 200);
    assert.equal(created.data.status, 'submitted');
    assert.equal(created.data.quantityKg, 2000);

    const reviewerDash = await call('reviewer', 'GET', '/v1/dashboard');
    assert.equal(reviewerDash.code, 200);
    assert.ok(reviewerDash.data.reviewQueueTotal >= 1);

    const pub = await call('reviewer', 'POST', `/v1/lots/${created.data.id}/review`, {
      decision: 'published',
      reason: 'Approved in streamlined flow test.',
    });
    assert.equal(pub.code, 200);

    const searchQ = await call('buyer', 'GET', '/v1/lots?q=Bhiwadi');
    assert.equal(searchQ.code, 200);
    assert.ok(searchQ.data.items.some((x: any) => x.id === created.data.id));
    const found = searchQ.data.items.find((x: any) => x.id === created.data.id);
    assert.equal(found.totalValueInr, 76000);

    const quickInq = await call('buyer', 'POST', `/v1/lots/${created.data.id}/inquiries`, {
      buyerId: 'buyer',
      quantity: 1,
      unit: 'tonnes',
    });
    assert.equal(quickInq.code, 200);

    const sellerDash = await call('producer', 'GET', '/v1/dashboard?organisationId=producer');
    assert.equal(sellerDash.code, 200);
    assert.ok(sellerDash.data.workspaceSummary.pendingInquiriesCount >= 1);

    const order = await call('producer', 'POST', `/v1/inquiries/${quickInq.data.id}/accept`);
    assert.equal(order.code, 200);

    assert.equal(
      (await call('reviewer', 'POST', `/v1/orders/${order.data.id}/events`, { event: 'checks_approved' })).code,
      200
    );
    assert.equal(
      (await call('producer', 'POST', `/v1/orders/${order.data.id}/events`, { event: 'picked_up' })).code,
      200
    );

    const buyerOrders = await call('buyer', 'GET', '/v1/orders?organisationId=buyer');
    assert.equal(buyerOrders.code, 200);
    assert.equal(buyerOrders.data.items[0].estimatedValueInr, 38000);
    assert.equal(buyerOrders.data.items[0].nextActionLabel, 'In transit to buyer');

    const billRes = await call('buyer', 'GET', `/v1/orders/${order.data.id}/bill`);
    assert.equal(billRes.code, 200);
    assert.ok(String(billRes.data.billNumber).startsWith('MV-BILL-'));
    assert.equal(billRes.data.billableKg, 1000);
    assert.equal(billRes.data.unitPriceInr, 38);
    assert.equal(billRes.data.subtotalInr, 38000);
  } finally {
    await app.close();
    await db.end();
  }
});

test('demo seed includes at least 15 multi-role records spanning pending, active, completed, and billed states', async () => {
  const db = await createDatabase(true);
  const app = await buildApp(db, { demo: true });
  const call = async (actor: string, url: string) => {
    const r = (await app.inject({
      method: 'GET',
      url,
      headers: { 'x-demo-actor': actor },
    } as any)) as unknown as { statusCode: number; json: () => any };
    return { code: r.statusCode, data: r.json() };
  };

  try {
    const prodLots = await call('producer', '/v1/lots?organisationId=producer');
    assert.equal(prodLots.code, 200);
    assert.ok(prodLots.data.items.length >= 7);

    const prodOrders = await call('producer', '/v1/orders?organisationId=producer');
    assert.equal(prodOrders.code, 200);
    const statuses = new Set(prodOrders.data.items.map((o: any) => o.status));
    assert.ok(statuses.has('closed'));
    assert.ok(statuses.has('delivered'));
    assert.ok(statuses.has('in_transit'));
    assert.ok(statuses.has('ready_for_pickup'));
    assert.ok(statuses.has('pending_checks'));
    assert.ok(statuses.has('disputed'));

    const completedBill = await call('buyer', '/v1/orders/demo-order-completed/bill');
    assert.equal(completedBill.code, 200);
    assert.equal(completedBill.data.subtotalInr, 10400);
    assert.equal(completedBill.data.dispatch.challanRef, 'CH-JP-104');

    const epr = await call('compliance', '/v1/epr/assessments?organisationId=producer');
    assert.equal(epr.code, 200);
    assert.equal(epr.data.items.length, 4);

    const reviewQ = await call('reviewer', '/v1/review/queue');
    assert.equal(reviewQ.code, 200);
    assert.ok(reviewQ.data.lots.length >= 1);
    assert.ok(reviewQ.data.orders.length >= 1);
    assert.ok(reviewQ.data.disputes.length >= 1);
    assert.ok(reviewQ.data.eprAssessments.length >= 2);
  } finally {
    await app.close();
    await db.end();
  }
});
