import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Database } from '../db/index.js';
import { authenticate, isPlatformReviewer, requireMembership, requireReviewer } from '../auth/policy.js';
import { bad } from './errors.js';
import { recordAudit } from './audit.js';

const idParam = z.object({ id: z.string().min(1) });

const eprBody = z.object({
  organisationId: z.string().min(1),
  wasteStream: z.string().trim().min(3).max(120),
  categorySlug: z.string().trim().max(80).optional(),
  legalRole: z.string().trim().min(3).max(120),
  financialYear: z.string().regex(/^20\d\d-\d\d$/),
  registrationReference: z.string().trim().max(120).optional(),
  supportingNotes: z.string().trim().max(1000).optional(),
  initialStatus: z.enum(['needs_expert_review', 'possibly_applicable']).default('needs_expert_review'),
});

const eprReviewBody = z.object({
  status: z.enum(['possibly_applicable', 'needs_expert_review', 'confirmed_applicable', 'not_applicable']),
  ruleSource: z.string().trim().max(240).optional(),
  reviewNotes: z.string().trim().min(8).max(1000),
});

export async function registerEprRoutes(
  app: FastifyInstance,
  db: Database,
  options: { demo: boolean }
): Promise<void> {
  app.get('/v1/epr/assessments', async (req) => {
    const user = await authenticate(req, options.demo);
    const q = z.object({ organisationId: z.string().min(1) }).parse(req.query);
    const reviewer = await isPlatformReviewer(db, user, options.demo);
    if (!reviewer) {
      await requireMembership(db, user, q.organisationId, ['owner', 'compliance']);
    }

    const rows = (
      await db.query(
        `SELECT id, organisation_id AS "organisationId", waste_stream, category_slug AS "categorySlug",
                legal_role, financial_year, registration_reference AS "registrationReference",
                supporting_notes AS "supportingNotes", status,
                rule_source AS "ruleSource", reviewer_id AS "reviewerId",
                reviewed_at AS "reviewedAt", review_notes AS "reviewNotes",
                created_at AS "createdAt"
         FROM epr_assessments
         WHERE organisation_id=$1
         ORDER BY created_at DESC`,
        [q.organisationId]
      )
    ).rows;

    return {
      items: rows,
      disclaimer:
        'EPR applicability depends on legal entity role, material category, thresholds, and reporting period. MedhaVerse never calculates statutory obligations from factory scrap weights and does not issue official EPR certificates.',
    };
  });

  app.post('/v1/epr/assessments', async (req) => {
    const user = await authenticate(req, options.demo);
    const b = eprBody.parse(req.body);
    await requireMembership(db, user, b.organisationId, ['owner', 'compliance']);

    if (b.categorySlug) {
      const cat = await db.query(`SELECT slug FROM material_categories WHERE slug=$1`, [b.categorySlug]);
      if (!cat.rows.length) {
        throw bad(400, `Unknown category '${b.categorySlug}'.`);
      }
    }

    const id = randomUUID();
    await db.query(
      `INSERT INTO epr_assessments (
        id, organisation_id, waste_stream, category_slug, legal_role, financial_year,
        registration_reference, supporting_notes, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        id,
        b.organisationId,
        b.wasteStream,
        b.categorySlug ?? null,
        b.legalRole,
        b.financialYear,
        b.registrationReference ?? null,
        b.supportingNotes ?? null,
        b.initialStatus,
      ]
    );

    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: b.organisationId,
      entityType: 'epr_assessment',
      entityId: id,
      action: 'created',
      details: `Intake saved (${b.initialStatus}); requires qualified specialist review; no liability calculated`,
    });

    return { id, status: b.initialStatus };
  });

  app.post('/v1/epr/assessments/:id/review', async (req) => {
    const user = await authenticate(req, options.demo);
    await requireReviewer(db, user, options.demo);
    const { id } = idParam.parse(req.params);
    const b = eprReviewBody.parse(req.body);

    if (b.status === 'confirmed_applicable') {
      if (!b.ruleSource || b.ruleSource.trim().length < 6) {
        throw bad(
          400,
          'Confirmed applicability requires an explicit statutory rule source, reviewer identity, and review date.',
          'RULE_SOURCE_REQUIRED'
        );
      }
    }

    const updated = await db.query(
      `UPDATE epr_assessments
       SET status=$1, rule_source=$2, reviewer_id=$3, reviewed_at=now(), review_notes=$4
       WHERE id=$5
       RETURNING id, organisation_id AS "organisationId", status, rule_source AS "ruleSource",
                 reviewer_id AS "reviewerId", reviewed_at AS "reviewedAt", review_notes AS "reviewNotes"`,
      [b.status, b.ruleSource ?? null, user.id, b.reviewNotes, id]
    );
    if (!updated.rows.length) throw bad(404, 'EPR assessment not found.');

    await db.query(
      `INSERT INTO reviews (id, entity_type, entity_id, reviewer_id, decision, reason, is_illustrative_demo)
       VALUES ($1, 'epr_assessment', $2, $3, $4, $5, $6)`,
      [randomUUID(), id, user.id, b.status, b.reviewNotes, options.demo]
    );

    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: updated.rows[0].organisationId,
      entityType: 'epr_assessment',
      entityId: id,
      action: `epr_${b.status}`,
      details: `${b.ruleSource ? `[${b.ruleSource}] ` : ''}${b.reviewNotes}`,
    });

    return updated.rows[0];
  });
}
