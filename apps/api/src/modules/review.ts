import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Database } from '../db/index.js';
import { authenticate, requireReviewer } from '../auth/policy.js';
import { bad } from './errors.js';
import { recordAudit, enqueueOutbox, recordLedgerEvent } from './audit.js';

const idParam = z.object({ id: z.string().min(1) });
const reviewLotBody = z.object({
  decision: z.enum(['published', 'needs_changes']),
  reason: z.string().trim().min(8).max(500),
});
const reviewOrgBody = z.object({
  decision: z.enum(['verified', 'needs_changes', 'suspended', 'pending']),
  reason: z.string().trim().min(8).max(500),
});

export async function registerReviewRoutes(
  app: FastifyInstance,
  db: Database,
  options: { demo: boolean }
): Promise<void> {
  app.get('/v1/review/queue', async (req) => {
    const user = await authenticate(req, options.demo);
    await requireReviewer(db, user, options.demo);

    const lots = (
      await db.query(
        `SELECT l.id, l.material, l.category_slug AS "categorySlug", l.description,
                l.quantity_kg, l.measurement_basis AS "measurementBasis",
                l.requires_classification_review AS "requiresClassificationReview",
                l.organisation_id, o.name AS "organisationName", s.city, s.state, l.created_at AS "createdAt"
         FROM lots l
         JOIN organisations o ON o.id = l.organisation_id
         JOIN sites s ON s.id = l.site_id
         WHERE l.status='submitted'
         ORDER BY l.created_at ASC LIMIT 100`
      )
    ).rows;

    const orders = (
      await db.query(
        `SELECT o.id, o.quantity_kg, o.status, o.checks_status AS "checksStatus",
                l.material, l.requires_classification_review AS "requiresClassificationReview",
                sel.name AS "sellerName", buy.name AS "buyerName", o.created_at AS "createdAt"
         FROM orders o
         JOIN lots l ON l.id = o.lot_id
         JOIN organisations sel ON sel.id = o.seller_id
         JOIN organisations buy ON buy.id = o.buyer_id
         WHERE o.status='pending_checks'
         ORDER BY o.created_at ASC LIMIT 100`
      )
    ).rows;

    const organisations = (
      await db.query(
        `SELECT id, name, city, state, registration_ref AS "registrationRef", status, review_reason AS "reviewReason", created_at AS "createdAt"
         FROM organisations
         WHERE status IN ('pending', 'unverified', 'needs_changes')
         ORDER BY created_at ASC LIMIT 50`
      )
    ).rows;

    const disputes = (
      await db.query(
        `SELECT d.id, d.order_id AS "orderId", d.reason_code AS "reasonCode", d.claimed_weight_kg AS "claimedWeightKg",
                d.description, d.status, o.quantity_kg AS "orderQuantityKg", l.material, d.created_at AS "createdAt"
         FROM disputes d
         JOIN orders o ON o.id = d.order_id
         JOIN lots l ON l.id = o.lot_id
         WHERE d.status='open'
         ORDER BY d.created_at ASC LIMIT 50`
      )
    ).rows;

    const eprAssessments = (
      await db.query(
        `SELECT e.id, e.organisation_id AS "organisationId", o.name AS "organisationName",
                e.waste_stream AS "wasteStream", e.legal_role AS "legalRole",
                e.financial_year AS "financialYear", e.status, e.registration_reference AS "registrationReference",
                e.created_at AS "createdAt"
         FROM epr_assessments e
         JOIN organisations o ON o.id = e.organisation_id
         WHERE e.status IN ('needs_expert_review', 'possibly_applicable')
         ORDER BY e.created_at ASC LIMIT 50`
      )
    ).rows;

    return { lots, orders, organisations, disputes, eprAssessments };
  });

  app.post('/v1/lots/:id/review', async (req) => {
    const user = await authenticate(req, options.demo);
    await requireReviewer(db, user, options.demo);
    const { id } = idParam.parse(req.params);
    const b = reviewLotBody.parse(req.body);

    if (!options.demo && b.decision === 'published') {
      throw bad(501, 'Live material classification and document review must be configured first.');
    }

    const existing = (
      await db.query(
        `SELECT l.*, o.status AS org_status FROM lots l JOIN organisations o ON o.id = l.organisation_id WHERE l.id=$1`,
        [id]
      )
    ).rows[0];
    if (!existing) throw bad(404, 'Lot not found.');
    if (existing.status !== 'submitted') throw bad(409, 'Lot is not awaiting review.');
    if (b.decision === 'published' && existing.org_status !== 'verified') {
      throw bad(409, `Cannot publish lot while seller organisation status is '${existing.org_status}'.`);
    }

    const conn = await db.connect();
    try {
      await conn.query('BEGIN');
      const r = await conn.query(
        `UPDATE lots
         SET status=$1,
             requires_classification_review=CASE WHEN $1='published' THEN false ELSE requires_classification_review END,
             review_reason=$2,
             reviewed_by=$3,
             reviewed_at=now(),
             updated_at=now(),
             version=version+1
         WHERE id=$4 AND status='submitted'
         RETURNING organisation_id`,
        [b.decision, b.reason, user.id, id]
      );
      if (!r.rows.length) throw bad(409, 'Lot is not awaiting review.');

      await conn.query(
        `INSERT INTO reviews (id, entity_type, entity_id, reviewer_id, decision, reason, is_illustrative_demo)
         VALUES ($1, 'lot', $2, $3, $4, $5, $6)`,
        [randomUUID(), id, user.id, b.decision, b.reason, options.demo]
      );
      await conn.query(
        `INSERT INTO lot_events (id, lot_id, actor_id, event_type, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [randomUUID(), id, user.id, b.decision, b.reason]
      );

      // Record 'listed' in ledger at most once per lot to prevent double-counting on reposts/edits.
      if (b.decision === 'published') {
        const alreadyListed = await conn.query(
          `SELECT id FROM ledger_events WHERE lot_id=$1 AND event_type='listed'`,
          [id]
        );
        if (!alreadyListed.rows.length) {
          await recordLedgerEvent(conn, {
            organisationId: existing.organisation_id,
            siteId: existing.site_id,
            streamKey: existing.category_slug,
            categorySlug: existing.category_slug,
            lotId: id,
            eventType: 'listed',
            measurementBasis: existing.measurement_basis === 'measured' ? 'measured' : 'self_reported',
            submittedQuantity: Number(existing.submitted_quantity ?? existing.quantity_kg),
            submittedUnit: (existing.submitted_unit as 'kg' | 'tonnes') ?? 'kg',
            quantityKg: Number(existing.quantity_kg),
            actorId: user.id,
            note: `Lot published on MedhaVerse (${b.reason}).`,
          });
        }
      }

      await conn.query('COMMIT');
    } catch (error) {
      await conn.query('ROLLBACK');
      throw error;
    } finally {
      conn.release();
    }

    await enqueueOutbox(db, `lot.${b.decision}`, 'lot', id, {
      organisationId: existing.organisation_id,
      reason: b.reason,
    });
    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: existing.organisation_id,
      entityType: 'lot',
      entityId: id,
      action: b.decision,
      details: b.reason,
    });

    return { id, status: b.decision };
  });

  app.post('/v1/organisations/:id/review', async (req) => {
    const user = await authenticate(req, options.demo);
    await requireReviewer(db, user, options.demo);
    const { id } = idParam.parse(req.params);
    const b = reviewOrgBody.parse(req.body);

    const updated = await db.query(
      `UPDATE organisations
       SET status=$1, review_reason=$2, reviewed_by=$3, reviewed_at=now()
       WHERE id=$4
       RETURNING id, name, status, review_reason AS "reviewReason"`,
      [b.decision, b.reason, user.id, id]
    );
    if (!updated.rows.length) throw bad(404, 'Organisation not found.');

    await db.query(
      `INSERT INTO reviews (id, entity_type, entity_id, reviewer_id, decision, reason, is_illustrative_demo)
       VALUES ($1, 'organisation', $2, $3, $4, $5, $6)`,
      [randomUUID(), id, user.id, b.decision, b.reason, options.demo]
    );
    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: id,
      entityType: 'organisation',
      entityId: id,
      action: `org_${b.decision}`,
      details: b.reason,
    });

    return updated.rows[0];
  });
}
