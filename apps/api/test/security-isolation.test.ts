import test from 'node:test';
import assert from 'node:assert/strict';
import { createDatabase } from '../src/db/index.js';
import { buildApp } from '../src/app.js';

test('role scoping, site assignment enforcement, suspended org block, and cross-tenant isolation', async () => {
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
    // 1. Site operator can list at assigned site ('jaipur') but is blocked at unassigned site ('bhiwadi')
    const assignedCreate = await call('operator', 'POST', '/v1/lots', {
      organisationId: 'producer',
      siteId: 'jaipur',
      categorySlug: 'steel-offcuts',
      material: 'Steel punching scrap',
      description: 'Clean mild steel sheet offcuts from Sitapura press line.',
      quantity: 1.5,
      unit: 'tonnes',
      condition: 'Dry, stacked',
    });
    assert.equal(assignedCreate.code, 200);
    assert.equal(assignedCreate.data.quantityKg, 1500);

    const unassignedCreate = await call('operator', 'POST', '/v1/lots', {
      organisationId: 'producer',
      siteId: 'bhiwadi',
      categorySlug: 'steel-offcuts',
      material: 'Bhiwadi steel offcuts',
      description: 'Clean mild steel sheet offcuts from Bhiwadi press line.',
      quantity: 500,
      unit: 'kg',
      condition: 'Dry',
    });
    assert.equal(unassignedCreate.code, 403);
    assert.equal(unassignedCreate.data.code, 'SITE_ACCESS_DENIED');

    // 2. Compliance manager cannot create lots or accept inquiries, but CAN access EPR
    const compLot = await call('compliance', 'POST', '/v1/lots', {
      organisationId: 'producer',
      siteId: 'jaipur',
      categorySlug: 'corrugated-cardboard',
      material: 'Cardboard',
      description: 'Clean corrugated offcuts for compliance permission test.',
      quantity: 100,
      unit: 'kg',
      condition: 'Dry',
    });
    assert.equal(compLot.code, 403);

    const compEpr = await call('compliance', 'POST', '/v1/epr/assessments', {
      organisationId: 'producer',
      wasteStream: 'Corrugated packaging',
      legalRole: 'Brand Owner',
      financialYear: '2026-27',
    });
    assert.equal(compEpr.code, 200);

    // 3. Cross-tenant private data isolation (evidence, inquiries, orders, EPR)
    const ev = await call('producer', 'POST', '/v1/evidence', {
      organisationId: 'producer',
      entityType: 'lot',
      entityId: 'sample-lot',
      title: 'Internal generator scale slip',
      docType: 'weighbridge_slip',
      fileName: 'slip-101.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 12000,
    });
    assert.equal(ev.code, 200);
    assert.equal((await call('buyer', 'GET', '/v1/evidence?organisationId=producer')).code, 403);
    assert.equal((await call('buyer', 'GET', '/v1/epr/assessments?organisationId=producer')).code, 403);
    assert.equal((await call('buyer', 'GET', '/v1/inquiries?organisationId=producer')).code, 403);
    assert.equal((await call('buyer', 'GET', '/v1/orders?organisationId=producer')).code, 403);

    // Public lot detail must NOT leak private evidence list or site internal area to buyer
    const publicDetail = await call('buyer', 'GET', '/v1/lots/sample-lot');
    assert.equal(publicDetail.code, 200);
    assert.equal(publicDetail.data.evidence.length, 0);
    assert.equal(publicDetail.data.industrialArea, null);

    // 4. Suspended organisation cannot submit lots or inquire
    const suspend = await call('reviewer', 'POST', '/v1/organisations/buyer/review', {
      decision: 'suspended',
      reason: 'Suspended during audit for verification mismatch.',
    });
    assert.equal(suspend.code, 200);
    const blockedInquiry = await call('buyer', 'POST', '/v1/lots/sample-lot/inquiries', {
      buyerId: 'buyer',
      quantityKg: 300,
      message: 'Should be blocked while buyer org is suspended.',
    });
    assert.equal(blockedInquiry.code, 403);
    assert.equal(blockedInquiry.data.code, 'ORG_SUSPENDED');
  } finally {
    await app.close();
    await db.end();
  }
});

test('non-demo production mode rejects x-demo-actor, demo checks, and demo reset', async () => {
  process.env.SUPABASE_URL = 'https://example-project.supabase.co';
  const db = await createDatabase(true);
  const app = await buildApp(db, { demo: false });

  try {
    const r1 = (await app.inject({
      method: 'GET',
      url: '/v1/me',
      headers: { 'x-demo-actor': 'producer' },
    } as any)) as unknown as { statusCode: number };
    assert.equal(r1.statusCode, 401);

    const r2 = (await app.inject({
      method: 'POST',
      url: '/v1/demo/reset',
    } as any)) as unknown as { statusCode: number };
    assert.equal(r2.statusCode, 403);
  } finally {
    delete process.env.SUPABASE_URL;
    await app.close();
    await db.end();
  }
});
