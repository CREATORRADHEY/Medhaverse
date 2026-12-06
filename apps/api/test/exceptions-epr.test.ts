import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase } from '../src/db/index.js';
import { buildApp } from '../src/app.js';

test('concurrent inquiry acceptance cannot over-allocate and idempotency keys prevent duplicate orders', async () => {
  const db = await createDatabase(true);
  const app = await buildApp(db, { demo: true });
  const call = async (
    actor: string,
    method: string,
    url: string,
    payload?: unknown,
    extraHeaders?: Record<string, string>
  ) => {
    const r = (await app.inject({
      method,
      url,
      headers: { 'x-demo-actor': actor, ...(extraHeaders ?? {}) },
      payload,
    } as any)) as unknown as { statusCode: number; json: () => any };
    return { code: r.statusCode, data: r.json() };
  };

  try {
    // Create second verified buyer org
    const second = await call('buyer', 'POST', '/v1/organisations', { name: 'Jaipur Kraft Mills' });
    await call('reviewer', 'POST', `/v1/organisations/${second.data.id}/review`, {
      decision: 'verified',
      reason: 'Verified for concurrency test.',
    });

    // Both buyers inquire for 800 kg each on sample-lot (1200 kg total)
    const inq1 = await call(
      'buyer',
      'POST',
      '/v1/lots/sample-lot/inquiries',
      { buyerId: 'buyer', quantityKg: 800, message: 'First buyer requesting 800 kg from Jaipur.' },
      { 'idempotency-key': 'inq-key-1' }
    );
    assert.equal(inq1.code, 200);

    // Replay same idempotency key returns same inquiry ID
    const inq1Replay = await call(
      'buyer',
      'POST',
      '/v1/lots/sample-lot/inquiries',
      { buyerId: 'buyer', quantityKg: 800, message: 'First buyer requesting 800 kg from Jaipur.' },
      { 'idempotency-key': 'inq-key-1' }
    );
    assert.equal(inq1Replay.code, 200);
    assert.equal(inq1Replay.data.id, inq1.data.id);

    // Mismatched payload on same idempotency key returns 409
    const inqConflict = await call(
      'buyer',
      'POST',
      '/v1/lots/sample-lot/inquiries',
      { buyerId: 'buyer', quantityKg: 700, message: 'Different payload with same key.' },
      { 'idempotency-key': 'inq-key-1' }
    );
    assert.equal(inqConflict.code, 409);

    const inq2 = await call('buyer', 'POST', '/v1/lots/sample-lot/inquiries', {
      buyerId: second.data.id,
      quantityKg: 800,
      message: 'Second buyer requesting 800 kg concurrently.',
    });
    assert.equal(inq2.code, 200);

    // Concurrent acceptance via Promise.all: exactly ONE succeeds, ONE fails with 409
    const [res1, res2] = await Promise.all([
      call('producer', 'POST', `/v1/inquiries/${inq1.data.id}/accept`),
      call('producer', 'POST', `/v1/inquiries/${inq2.data.id}/accept`),
    ]);
    const codes = [res1.code, res2.code].sort();
    assert.deepEqual(codes, [200, 409]);

    const lotAfter = await call('producer', 'GET', '/v1/lots/sample-lot');
    assert.equal(lotAfter.data.availableKg, 400);

    // Cancelling the accepted order restores availableKg without double-counting ledger
    const createdOrderId = res1.code === 200 ? res1.data.id : res2.data.id;
    const cancel = await call('producer', 'POST', `/v1/orders/${createdOrderId}/events`, {
      event: 'cancelled',
      note: 'Buyer transport cancelled before dispatch.',
    });
    assert.equal(cancel.code, 200);
    assert.equal(cancel.data.status, 'cancelled');

    const lotRestored = await call('producer', 'GET', '/v1/lots/sample-lot');
    assert.equal(lotRestored.data.availableKg, 1200);
    assert.equal(lotRestored.data.status, 'published');
  } finally {
    await app.close();
    await db.end();
  }
});

test('invalid category, expired evidence gate, partial pickup, disputed weight, and noncommittal EPR', async () => {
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
    // 1. Invalid category rejected
    const badCat = await call('producer', 'POST', '/v1/lots', {
      organisationId: 'producer',
      siteId: 'jaipur',
      categorySlug: 'nuclear-slag',
      material: 'Slag',
      description: 'Attempting an invalid material category submission.',
      quantity: 100,
      unit: 'kg',
      condition: 'Dry',
    });
    assert.equal(badCat.code, 400);
    assert.equal(badCat.data.code, 'INVALID_CATEGORY');

    // 2. Invalid upload MIME rejected
    const badMime = await call('producer', 'POST', '/v1/evidence', {
      organisationId: 'producer',
      entityType: 'lot',
      entityId: 'sample-lot',
      title: 'Executable script',
      docType: 'permit',
      fileName: 'script.sh',
      mimeType: 'application/x-sh',
      sizeBytes: 512,
    });
    assert.equal(badMime.code, 400);
    assert.equal(badMime.data.code, 'INVALID_UPLOAD');

    // 3. Expired evidence blocks checks_approved and pickup
    const inq = await call('buyer', 'POST', '/v1/lots/sample-lot/inquiries', {
      buyerId: 'buyer',
      quantityKg: 500,
      message: 'Ordering 500 kg with an expired certificate test.',
    });
    const order = await call('producer', 'POST', `/v1/inquiries/${inq.data.id}/accept`);
    assert.equal(order.code, 200);

    const expiredEv = await call('producer', 'POST', '/v1/evidence', {
      organisationId: 'producer',
      entityType: 'order',
      entityId: order.data.id,
      title: 'Expired site NOC',
      docType: 'noc',
      fileName: 'old-noc.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2400,
      expiresAt: new Date(Date.now() - 86_400_000).toISOString(),
    });
    assert.equal(expiredEv.code, 200);
    assert.equal(expiredEv.data.status, 'expired');

    const blockedCheck = await call('reviewer', 'POST', `/v1/orders/${order.data.id}/events`, {
      event: 'checks_approved',
      note: 'Attempting check while expired evidence exists.',
    });
    assert.equal(blockedCheck.code, 422);
    assert.equal(blockedCheck.data.code, 'EVIDENCE_EXPIRED');

    // Mark expired evidence rejected by reviewer so non-expired evidence remains, then test partial pickup + dispute
    await call('reviewer', 'POST', `/v1/evidence/${expiredEv.data.id}/review`, {
      decision: 'rejected',
      reason: 'Superseded expired document removed from active gate.',
    });

    const approvedCheck = await call('reviewer', 'POST', `/v1/orders/${order.data.id}/events`, {
      event: 'checks_approved',
      note: 'Illustrative check approved after expired file replacement.',
    });
    assert.equal(approvedCheck.code, 200);

    // Partial pickup (400 kg of 500 kg reserved)
    const partialPickup = await call('producer', 'POST', `/v1/orders/${order.data.id}/events`, {
      event: 'picked_up',
      quantity: 400,
      unit: 'kg',
      vehicleRef: 'RJ14-TR-4402',
      challanRef: 'CH-2026-09',
      note: 'First truck carried 400 kg of 500 kg reserved.',
    });
    assert.equal(partialPickup.code, 200);
    assert.equal(partialPickup.data.status, 'in_transit');

    const delivered = await call('producer', 'POST', `/v1/orders/${order.data.id}/events`, {
      event: 'delivered',
      quantity: 400,
      unit: 'kg',
      note: 'Delivered 400 kg to buyer yard.',
    });
    assert.equal(delivered.code, 200);

    // Buyer raises weight mismatch dispute
    const disputed = await call('buyer', 'POST', `/v1/orders/${order.data.id}/events`, {
      event: 'disputed',
      reasonCode: 'weight_mismatch',
      claimedWeightKg: 365,
      note: 'Buyer weighbridge recorded 365 kg instead of 400 kg.',
    });
    assert.equal(disputed.code, 200);
    assert.equal(disputed.data.status, 'disputed');

    // Reviewer resolves dispute at 365 kg accepted
    const resolved = await call('reviewer', 'POST', `/v1/orders/${order.data.id}/events`, {
      event: 'dispute_resolved_accepted',
      quantity: 365,
      unit: 'kg',
      note: 'Both parties agreed on buyer weighbridge reading of 365 kg.',
    });
    assert.equal(resolved.code, 200);
    assert.equal(resolved.data.status, 'closed');

    // 4. Noncommittal EPR intake & confirmation gate
    const epr = await call('producer', 'POST', '/v1/epr/assessments', {
      organisationId: 'producer',
      wasteStream: 'Corrugated packaging',
      categorySlug: 'corrugated-cardboard',
      legalRole: 'Packaging Converter',
      financialYear: '2026-27',
      initialStatus: 'possibly_applicable',
    });
    assert.equal(epr.code, 200);
    assert.equal(epr.data.status, 'possibly_applicable');

    const confirmWithoutRule = await call('reviewer', 'POST', `/v1/epr/assessments/${epr.data.id}/review`, {
      status: 'confirmed_applicable',
      reviewNotes: 'Trying to confirm without statutory rule source.',
    });
    assert.equal(confirmWithoutRule.code, 400);
    assert.equal(confirmWithoutRule.data.code, 'RULE_SOURCE_REQUIRED');

    const confirmWithRule = await call('reviewer', 'POST', `/v1/epr/assessments/${epr.data.id}/review`, {
      status: 'confirmed_applicable',
      ruleSource: 'Plastic Waste Management Rules 2016 (Schedule II)',
      reviewNotes: 'Confirmed applicability with documented legal entity role and period.',
    });
    assert.equal(confirmWithRule.code, 200);
    assert.equal(confirmWithRule.data.status, 'confirmed_applicable');
  } finally {
    await app.close();
    await db.end();
  }
});
