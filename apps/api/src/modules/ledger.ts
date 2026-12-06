import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Database } from '../db/index.js';
import { authenticate, requireMembership, requireSiteAccess } from '../auth/policy.js';
import { bad } from './errors.js';
import { normaliseQuantityKg, roundKg } from './units.js';
import { recordAudit, recordLedgerEvent } from './audit.js';

const recordLedgerBody = z.object({
  organisationId: z.string().min(1),
  siteId: z.string().min(1),
  categorySlug: z.string().min(2).max(80),
  streamKey: z.string().trim().min(2).max(100).optional(),
  eventType: z.enum(['generated_estimated', 'generated_measured', 'processed_confirmed']),
  quantity: z.number().positive().max(10_000_000),
  unit: z.enum(['kg', 'tonnes']).default('kg'),
  evidenceId: z.string().optional(),
  lotId: z.string().optional(),
  orderId: z.string().optional(),
  note: z.string().trim().min(6).max(500),
});

export async function registerLedgerRoutes(
  app: FastifyInstance,
  db: Database,
  options: { demo: boolean }
): Promise<void> {
  app.get('/v1/ledger', async (req) => {
    const user = await authenticate(req, options.demo);
    const q = z
      .object({
        organisationId: z.string().min(1),
        siteId: z.string().optional(),
        streamKey: z.string().optional(),
      })
      .parse(req.query);

    const mem = await requireMembership(db, user, q.organisationId);
    if (q.siteId && mem.role === 'operator') {
      await requireSiteAccess(db, user, q.organisationId, mem.role, q.siteId);
    }

    const params: unknown[] = [q.organisationId];
    const clauses = ['le.organisation_id = $1'];
    if (q.siteId) {
      params.push(q.siteId);
      clauses.push(`le.site_id = $${params.length}`);
    }
    if (q.streamKey) {
      params.push(q.streamKey);
      clauses.push(`le.stream_key = $${params.length}`);
    }

    if (mem.role === 'operator') {
      const assigned = (
        await db.query(
          `SELECT site_id FROM site_assignments WHERE actor_id=$1 AND organisation_id=$2`,
          [user.id, q.organisationId]
        )
      ).rows.map((r: { site_id: string }) => r.site_id);
      if (!assigned.length) {
        return {
          items: [],
          events: [],
          summary: {
            generatedEstimatedKg: 0,
            generatedMeasuredKg: 0,
            listedKg: 0,
            allocatedKg: 0,
            pickedUpKg: 0,
            deliveredKg: 0,
            acceptedKg: 0,
            rejectedKg: 0,
            processedConfirmedKg: 0,
          },
          closedExchangeKg: 0,
          note: 'No assigned site records for this operator.',
        };
      }
      clauses.push(`le.site_id = ANY($${params.length + 1}::text[])`);
      params.push(assigned);
    }

    const events = (
      await db.query(
        `SELECT le.id, le.organisation_id AS "organisationId", le.site_id AS "siteId",
                s.name AS "siteName", s.city, le.stream_key AS "streamKey",
                le.category_slug AS "categorySlug", le.lot_id AS "lotId", le.order_id AS "orderId",
                le.event_type AS "eventType", le.measurement_basis AS "measurementBasis",
                le.submitted_quantity AS "submittedQuantity", le.submitted_unit AS "submittedUnit",
                le.quantity_kg AS "quantityKg", le.evidence_id AS "evidenceId",
                le.actor_id AS "actorId", le.note, le.created_at AS "createdAt"
         FROM ledger_events le
         LEFT JOIN sites s ON s.id = le.site_id
         WHERE ${clauses.join(' AND ')}
         ORDER BY le.created_at DESC LIMIT 200`,
        params
      )
    ).rows;

    const sumFor = (type: string) =>
      roundKg(
        events
          .filter((e: Record<string, unknown>) => e.eventType === type)
          .reduce((acc: number, e: Record<string, unknown>) => acc + Number(e.quantityKg), 0)
      );

    const lots = (
      await db.query(
        `SELECT id, material, quantity_kg, status, measurement_basis, created_at
         FROM lots WHERE organisation_id=$1 ORDER BY created_at DESC LIMIT 100`,
        [q.organisationId]
      )
    ).rows;

    const closedOrders = (
      await db.query(
        `SELECT id, quantity_kg, accepted_kg, status FROM orders WHERE seller_id=$1 AND status='closed'`,
        [q.organisationId]
      )
    ).rows;

    const closedExchangeKg = roundKg(
      closedOrders.reduce(
        (n: number, x: Record<string, unknown>) =>
          n + Number(Number(x.accepted_kg) > 0 ? x.accepted_kg : x.quantity_kg),
        0
      )
    );

    return {
      items: lots.map((x: Record<string, unknown>) => ({
        ...x,
        quantity_kg: Number(x.quantity_kg),
        evidenceStatus: x.measurement_basis === 'measured' ? 'measured_self_reported' : 'self_reported',
      })),
      events: events.map((e: Record<string, unknown>) => ({
        ...e,
        submittedQuantity: Number(e.submittedQuantity),
        quantityKg: Number(e.quantityKg),
        quantityUnit: 'kg',
      })),
      summary: {
        generatedEstimatedKg: sumFor('generated_estimated'),
        generatedMeasuredKg: sumFor('generated_measured'),
        listedKg: sumFor('listed'),
        allocatedKg: sumFor('allocated'),
        pickedUpKg: sumFor('picked_up'),
        deliveredKg: sumFor('delivered'),
        acceptedKg: sumFor('accepted'),
        rejectedKg: sumFor('rejected'),
        processedConfirmedKg: sumFor('processed_confirmed'),
      },
      closedExchangeKg,
      note: 'User-entered quantities are self-reported until supported by checked evidence. Reposts or cancelled orders are never double-counted. Pickup or delivery does not prove final processing unless processed_confirmed is backed by verified evidence.',
    };
  });

  app.post('/v1/ledger/events', async (req) => {
    const user = await authenticate(req, options.demo);
    const b = recordLedgerBody.parse(req.body);
    const mem = await requireMembership(db, user, b.organisationId, ['owner', 'operator', 'compliance']);
    await requireSiteAccess(db, user, b.organisationId, mem.role, b.siteId);

    const cat = await db.query(`SELECT slug FROM material_categories WHERE slug=$1`, [b.categorySlug]);
    if (!cat.rows.length) throw bad(400, 'Invalid material category.');

    if (b.eventType === 'processed_confirmed') {
      if (!b.evidenceId) {
        throw bad(422, 'Recording processed_confirmed requires a supporting evidence file ID.', 'EVIDENCE_REQUIRED');
      }
      const ev = await db.query(
        `SELECT id, status FROM evidence_files WHERE id=$1 AND organisation_id=$2`,
        [b.evidenceId, b.organisationId]
      );
      if (!ev.rows.length) {
        throw bad(404, 'Referenced evidence file was not found for this organisation.');
      }
      if (ev.rows[0].status === 'rejected' || ev.rows[0].status === 'expired') {
        throw bad(422, 'Referenced evidence file is rejected or expired.');
      }
    }

    const quantityKg = normaliseQuantityKg(b.quantity, b.unit);
    const basis =
      b.eventType === 'processed_confirmed'
        ? 'evidenced'
        : b.eventType === 'generated_measured'
          ? 'measured'
          : 'estimated';

    const id = await recordLedgerEvent(db, {
      organisationId: b.organisationId,
      siteId: b.siteId,
      streamKey: b.streamKey || b.categorySlug,
      categorySlug: b.categorySlug,
      lotId: b.lotId ?? null,
      orderId: b.orderId ?? null,
      eventType: b.eventType,
      measurementBasis: basis,
      submittedQuantity: b.quantity,
      submittedUnit: b.unit,
      quantityKg,
      evidenceId: b.evidenceId ?? null,
      actorId: user.id,
      note: b.note,
    });

    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: b.organisationId,
      entityType: 'ledger_event',
      entityId: id,
      action: b.eventType,
      details: `${quantityKg} kg (${basis}): ${b.note}`,
    });

    return {
      id,
      eventType: b.eventType,
      measurementBasis: basis,
      quantityKg,
      quantityUnit: 'kg',
    };
  });
}
