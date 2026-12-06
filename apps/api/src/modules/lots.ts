import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Database } from '../db/index.js';
import {
  authenticate,
  isPlatformReviewer,
  requireMembership,
  requireOrgNotSuspended,
  requireSiteAccess,
} from '../auth/policy.js';
import { bad } from './errors.js';
import { normaliseQuantityKg } from './units.js';
import { getLotPermittedActions, type LotStatus } from './state-machines.js';
import { recordAudit, enqueueOutbox } from './audit.js';
import { withIdempotency } from './idempotency.js';
import { ALLOWED_MIMES } from './evidence.js';

const idParam = z.object({ id: z.string().min(1) });

const inlineEvidenceSchema = z.object({
  title: z.string().trim().min(2).max(150),
  docType: z.string().trim().min(2).max(80).default('weighment_photo'),
  fileName: z.string().trim().min(3).max(180),
  mimeType: z.string().trim().min(3).max(100).default('application/pdf'),
  sizeBytes: z.number().int().positive().max(10_000_000).default(35000),
  expiresAt: z.string().datetime().nullable().optional(),
});

const createLotBody = z.object({
  organisationId: z.string().min(1),
  siteId: z.string().min(1),
  categorySlug: z.string().trim().min(2).max(80).default('corrugated-cardboard'),
  material: z.string().trim().min(2).max(100),
  origin: z.string().trim().min(2).max(160).default('Factory floor / conversion line'),
  description: z.string().trim().max(2000).optional(),
  measurementBasis: z.enum(['measured', 'estimated']).default('measured'),
  quantity: z.number().positive().max(10_000_000).optional(),
  quantityKg: z.number().positive().max(10_000_000).optional(),
  unit: z.enum(['kg', 'tonnes']).default('kg'),
  minQuantityKg: z.number().positive().max(10_000_000).optional(),
  pricePerKg: z.number().nonnegative().max(1_000_000).nullable().optional(),
  condition: z.string().trim().min(2).max(250),
  availabilityWindow: z.string().trim().min(3).max(160).default('Ready for scheduled pickup'),
  availableFrom: z.string().datetime().nullable().optional(),
  availableUntil: z.string().datetime().nullable().optional(),
  submitNow: z.boolean().default(false),
  evidence: inlineEvidenceSchema.optional(),
});

const patchLotBody = z.object({
  categorySlug: z.string().trim().min(2).max(80).optional(),
  material: z.string().trim().min(2).max(100).optional(),
  origin: z.string().trim().min(3).max(160).optional(),
  description: z.string().trim().min(20).max(2000).optional(),
  measurementBasis: z.enum(['measured', 'estimated']).optional(),
  quantity: z.number().positive().max(10_000_000).optional(),
  unit: z.enum(['kg', 'tonnes']).optional(),
  minQuantityKg: z.number().positive().max(10_000_000).optional(),
  pricePerKg: z.number().nonnegative().max(1_000_000).nullable().optional(),
  condition: z.string().trim().min(2).max(250).optional(),
  availabilityWindow: z.string().trim().min(3).max(160).optional(),
  version: z.number().int().nonnegative().optional(),
});

function buildMatchReasons(
  row: Record<string, any>,
  filters: { material?: string; category?: string; location?: string; condition?: string; minQuantityKg?: number }
): string[] {
  const reasons: string[] = [];
  if (row.category_label) {
    reasons.push(`Category: ${row.category_label}`);
  }
  if (row.city && row.state) {
    reasons.push(`Location: ${row.city}, ${row.state}`);
  }
  if (filters.material && String(row.material).toLowerCase().includes(filters.material.toLowerCase())) {
    reasons.push(`Matches "${filters.material}"`);
  }
  if (filters.location && `${row.city} ${row.state}`.toLowerCase().includes(filters.location.toLowerCase())) {
    reasons.push(`Located in ${filters.location}`);
  }
  if (filters.minQuantityKg && Number(row.available_kg) >= filters.minQuantityKg) {
    reasons.push(`Meets >= ${filters.minQuantityKg.toLocaleString('en-IN')} kg volume`);
  }
  if (row.measurement_basis === 'measured') {
    reasons.push('Scale-measured quantity');
  } else {
    reasons.push('Estimated quantity (self-reported)');
  }
  return reasons.slice(0, 4);
}

function shapeLot(
  row: Record<string, any>,
  options: { isOwnerOrReviewer?: boolean; matchReasons?: string[]; evidenceCount?: number } = {}
) {
  return {
    id: row.id,
    organisationId: row.organisation_id,
    siteId: row.site_id,
    siteName: row.site_name ?? undefined,
    city: row.city ?? 'Jaipur',
    state: row.state ?? 'Rajasthan',
    categorySlug: row.category_slug,
    categoryLabel: row.category_label ?? row.category_slug,
    material: row.material,
    origin: row.origin,
    description: row.description,
    measurementBasis: row.measurement_basis,
    submittedQuantity: Number(row.submitted_quantity ?? row.quantity_kg),
    submittedUnit: row.submitted_unit ?? 'kg',
    quantityKg: Number(row.quantity_kg),
    availableKg: Number(row.available_kg),
    minQuantityKg: Number(row.min_quantity_kg ?? 1),
    quantityUnit: 'kg' as const,
    pricePerKg: row.price_per_kg == null ? null : Number(row.price_per_kg),
    totalValueInr:
      row.price_per_kg == null
        ? null
        : Math.round(Number(row.available_kg) * Number(row.price_per_kg)),
    currency: row.currency ?? 'INR',
    condition: row.condition,
    availabilityWindow: row.availability_window ?? 'Ready for scheduled pickup',
    availableFrom: row.available_from ?? null,
    availableUntil: row.available_until ?? null,
    status: row.status as LotStatus,
    requiresClassificationReview: Boolean(row.requires_classification_review),
    reviewReason: options.isOwnerOrReviewer ? row.review_reason ?? null : null,
    isIllustrative: Boolean(row.is_illustrative),
    version: Number(row.version ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
    evidenceCount: options.evidenceCount ?? Number(row.evidence_count ?? 0),
    matchReasons: options.matchReasons ?? [],
  };
}

export async function registerLotRoutes(
  app: FastifyInstance,
  db: Database,
  options: { demo: boolean }
): Promise<void> {
  app.get('/v1/categories', async () => {
    const rows = (
      await db.query(
        `SELECT slug, label, stream_group AS "streamGroup",
                requires_expert_review AS "requiresExpertReview",
                permitted_in_pilot AS "permittedInPilot",
                default_evidence_note AS "defaultEvidenceNote"
         FROM material_categories
         ORDER BY label ASC`
      )
    ).rows;
    return { items: rows };
  });

  app.get('/v1/lots', async (req) => {
    const user = await authenticate(req, options.demo);
    const q = z
      .object({
        organisationId: z.string().optional(),
        q: z.string().optional(),
        material: z.string().optional(),
        category: z.string().optional(),
        location: z.string().optional(),
        condition: z.string().optional(),
        availability: z.string().optional(),
        minQuantityKg: z.coerce.number().nonnegative().optional(),
        maxQuantityKg: z.coerce.number().positive().optional(),
        status: z.string().optional(),
        limit: z.coerce.number().int().min(1).max(100).default(24),
        offset: z.coerce.number().int().min(0).default(0),
      })
      .parse(req.query);

    if (q.organisationId) {
      await requireMembership(db, user, q.organisationId);
      const params: unknown[] = [q.organisationId];
      const clauses = ['l.organisation_id = $1'];
      if (q.status) {
        params.push(q.status);
        clauses.push(`l.status = $${params.length}`);
      }
      const totalRes = await db.query(
        `SELECT COUNT(*)::int AS total FROM lots l WHERE ${clauses.join(' AND ')}`,
        params
      );
      const total = Number(totalRes.rows[0]?.total ?? 0);
      params.push(q.limit, q.offset);
      const rows = (
        await db.query(
          `SELECT l.*, s.name AS site_name, s.city, s.state, c.label AS category_label
           FROM lots l
           JOIN sites s ON s.id = l.site_id
           LEFT JOIN material_categories c ON c.slug = l.category_slug
           WHERE ${clauses.join(' AND ')}
           ORDER BY l.created_at DESC
           LIMIT $${params.length - 1} OFFSET $${params.length}`,
          params
        )
      ).rows;

      return {
        items: rows.map((r) => shapeLot(r, { isOwnerOrReviewer: true })),
        total,
        limit: q.limit,
        offset: q.offset,
        hasMore: q.offset + rows.length < total,
      };
    }

    const params: unknown[] = [];
    const clauses = [
      `l.status = 'published'`,
      `l.available_kg > 0`,
      `o.status = 'verified'`,
    ];

    if (q.q?.trim()) {
      params.push(`%${q.q.trim()}%`);
      clauses.push(
        `(lower(l.material) LIKE lower($${params.length}) OR lower(l.description) LIKE lower($${params.length}) OR lower(l.condition) LIKE lower($${params.length}) OR lower(c.label) LIKE lower($${params.length}) OR lower(s.city) LIKE lower($${params.length}) OR lower(s.state) LIKE lower($${params.length}) OR lower(COALESCE(s.industrial_area, '')) LIKE lower($${params.length}))`
      );
    }
    if (q.material?.trim()) {
      params.push(`%${q.material.trim()}%`);
      clauses.push(
        `(lower(l.material) LIKE lower($${params.length}) OR lower(l.description) LIKE lower($${params.length}) OR lower(l.origin) LIKE lower($${params.length}))`
      );
    }
    if (q.category?.trim()) {
      params.push(q.category.trim());
      clauses.push(`l.category_slug = $${params.length}`);
    }
    if (q.location?.trim()) {
      params.push(`%${q.location.trim()}%`);
      clauses.push(
        `(lower(s.city) LIKE lower($${params.length}) OR lower(s.state) LIKE lower($${params.length}))`
      );
    }
    if (q.condition?.trim()) {
      params.push(`%${q.condition.trim()}%`);
      clauses.push(`lower(l.condition) LIKE lower($${params.length})`);
    }
    if (q.availability?.trim()) {
      params.push(`%${q.availability.trim()}%`);
      clauses.push(`lower(l.availability_window) LIKE lower($${params.length})`);
    }
    if (q.minQuantityKg !== undefined) {
      params.push(q.minQuantityKg);
      clauses.push(`l.available_kg >= $${params.length}`);
    }
    if (q.maxQuantityKg !== undefined) {
      params.push(q.maxQuantityKg);
      clauses.push(`l.available_kg <= $${params.length}`);
    }

    const totalRes = await db.query(
      `SELECT COUNT(*)::int AS total
       FROM lots l
       JOIN organisations o ON o.id = l.organisation_id
       JOIN sites s ON s.id = l.site_id
       LEFT JOIN material_categories c ON c.slug = l.category_slug
       WHERE ${clauses.join(' AND ')}`,
      params
    );
    const total = Number(totalRes.rows[0]?.total ?? 0);

    params.push(q.limit, q.offset);
    const rows = (
      await db.query(
        `SELECT l.*, s.city, s.state, c.label AS category_label
         FROM lots l
         JOIN organisations o ON o.id = l.organisation_id
         JOIN sites s ON s.id = l.site_id
         LEFT JOIN material_categories c ON c.slug = l.category_slug
         WHERE ${clauses.join(' AND ')}
         ORDER BY l.created_at DESC
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params
      )
    ).rows;

    return {
      items: rows.map((r) =>
        shapeLot(r, {
          isOwnerOrReviewer: false,
          matchReasons: buildMatchReasons(r, {
            material: q.material,
            category: q.category,
            location: q.location,
            condition: q.condition,
            minQuantityKg: q.minQuantityKg,
          }),
        })
      ),
      total,
      limit: q.limit,
      offset: q.offset,
      hasMore: q.offset + rows.length < total,
    };
  });

  app.get('/v1/lots/:id', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = idParam.parse(req.params);
    const r = await db.query(
      `SELECT l.*, s.name AS site_name, s.city, s.state, s.industrial_area, c.label AS category_label,
              c.default_evidence_note
       FROM lots l
       JOIN sites s ON s.id = l.site_id
       LEFT JOIN material_categories c ON c.slug = l.category_slug
       WHERE l.id=$1`,
      [id]
    );
    const lot = r.rows[0];
    if (!lot) throw bad(404, 'Lot not found.');

    const reviewer = await isPlatformReviewer(db, user, options.demo);
    let isMember = false;
    try {
      await requireMembership(db, user, lot.organisation_id);
      isMember = true;
    } catch {
      isMember = false;
    }

    if (lot.status !== 'published' && !isMember && !reviewer) {
      throw bad(403, 'Not permitted for this organisation.');
    }

    const showPrivate = isMember || reviewer;
    const evidenceRows = showPrivate
      ? (
          await db.query(
            `SELECT id, title, doc_type AS "docType", file_name AS "fileName", status,
                    expires_at AS "expiresAt", created_at AS "createdAt"
             FROM evidence_files
             WHERE organisation_id=$1 AND entity_type='lot' AND entity_id=$2
             ORDER BY created_at DESC`,
            [lot.organisation_id, id]
          )
        ).rows
      : [];

    const evidenceCountRes = await db.query(
      `SELECT COUNT(*)::int AS cnt FROM evidence_files WHERE entity_type='lot' AND entity_id=$1 AND status != 'rejected'`,
      [id]
    );
    const evidenceCount = Number(evidenceCountRes.rows[0]?.cnt ?? 0);

    const events = showPrivate
      ? (
          await db.query(
            `SELECT id, actor_id AS "actorId", event_type AS "eventType", details, created_at AS "createdAt"
             FROM lot_events WHERE lot_id=$1 ORDER BY created_at ASC`,
            [id]
          )
        ).rows
      : [];

    return {
      ...shapeLot(lot, {
        isOwnerOrReviewer: showPrivate,
        evidenceCount,
        matchReasons: buildMatchReasons(lot, {}),
      }),
      siteName: showPrivate ? lot.site_name : `${lot.city} cluster`,
      industrialArea: showPrivate ? lot.industrial_area : null,
      defaultEvidenceNote: lot.default_evidence_note,
      permittedActions: getLotPermittedActions(lot.status, isMember, reviewer),
      evidence: evidenceRows,
      events,
    };
  });

  app.post('/v1/lots', async (req, reply) => {
    const user = await authenticate(req, options.demo);
    const b = createLotBody.parse(req.body);
    return withIdempotency(db, req, reply, user, 'POST:/v1/lots', async () => {
      const mem = await requireMembership(db, user, b.organisationId, ['owner', 'operator']);
      await requireOrgNotSuspended(db, b.organisationId, b.submitNow);
      await requireSiteAccess(db, user, b.organisationId, mem.role, b.siteId);

      const catRes = await db.query(
        `SELECT slug, requires_expert_review, permitted_in_pilot FROM material_categories WHERE slug=$1`,
        [b.categorySlug]
      );
      const cat = catRes.rows[0] as
        | { slug: string; requires_expert_review: boolean; permitted_in_pilot: boolean }
        | undefined;
      if (!cat) {
        throw bad(400, `Invalid material category '${b.categorySlug}'. Choose a recognised category or 'unknown' for human review.`, 'INVALID_CATEGORY');
      }
      if (!cat.permitted_in_pilot) {
        throw bad(400, 'This category is not permitted in the current pilot.', 'CATEGORY_NOT_PERMITTED');
      }

      if (b.evidence) {
        if (!(ALLOWED_MIMES as readonly string[]).includes(b.evidence.mimeType)) {
          throw bad(
            400,
            `Unsupported file type '${b.evidence.mimeType}'. Allowed types: PDF, JPEG, PNG, WebP, CSV.`,
            'INVALID_UPLOAD'
          );
        }
        if (!options.demo && !process.env.EVIDENCE_STORAGE_BUCKET) {
          throw bad(
            501,
            'Private object storage bucket must be configured before uploading live evidence.',
            'STORAGE_NOT_CONFIGURED'
          );
        }
      }

      const rawQty = b.quantity ?? b.quantityKg;
      if (!rawQty) {
        throw bad(400, 'Provide a positive material quantity.');
      }
      const quantityKg = normaliseQuantityKg(rawQty, b.unit);
      const minQtyKg = b.minQuantityKg ?? 1;
      if (minQtyKg > quantityKg) {
        throw bad(400, 'Minimum order quantity cannot exceed total lot quantity.');
      }

      const id = randomUUID();
      const initialStatus: LotStatus = b.submitNow ? 'submitted' : 'draft';
      const resolvedDescription =
        b.description && b.description.trim().length >= 2
          ? b.description.trim()
          : `${b.material.trim()} — ${b.condition.trim()}`;
      const requiresClassificationReview = Boolean(cat.requires_expert_review) || cat.slug === 'unknown';

      const conn = await db.connect();
      try {
        await conn.query('BEGIN');
        await conn.query(
          `INSERT INTO lots (
            id, organisation_id, site_id, category_slug, material, origin, description,
            measurement_basis, submitted_quantity, submitted_unit, quantity_kg, available_kg,
            min_quantity_kg, price_per_kg, condition, availability_window,
            available_from, available_until, status, requires_classification_review, is_illustrative
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)`,
          [
            id,
            b.organisationId,
            b.siteId,
            cat.slug,
            b.material,
            b.origin,
            resolvedDescription,
            b.measurementBasis,
            rawQty,
            b.unit,
            quantityKg,
            quantityKg,
            minQtyKg,
            b.pricePerKg ?? null,
            b.condition,
            b.availabilityWindow,
            b.availableFrom ?? null,
            b.availableUntil ?? null,
            initialStatus,
            requiresClassificationReview,
            options.demo,
          ]
        );
        await conn.query(
          `INSERT INTO lot_events (id, lot_id, actor_id, event_type, details)
           VALUES ($1, $2, $3, 'draft_created', $4)`,
          [
            randomUUID(),
            id,
            user.id,
            `Draft created: ${rawQty} ${b.unit} (${quantityKg} kg normalised, ${b.measurementBasis}).`,
          ]
        );
        if (b.evidence) {
          const isPastExpiry = b.evidence.expiresAt
            ? new Date(b.evidence.expiresAt).getTime() <= Date.now()
            : false;
          const evStatus = isPastExpiry ? 'expired' : 'uploaded';
          const evId = randomUUID();
          const safeFileName = b.evidence.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
          const storageKey = `${options.demo ? 'demo' : 'private'}/${b.organisationId}/lot/${id}/${evId}-${safeFileName}`;
          await conn.query(
            `INSERT INTO evidence_files (
              id, organisation_id, entity_type, entity_id, title, doc_type,
              file_name, mime_type, size_bytes, storage_key, status, expires_at, uploaded_by
            ) VALUES ($1,$2,'lot',$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
            [
              evId,
              b.organisationId,
              id,
              b.evidence.title,
              b.evidence.docType,
              safeFileName,
              b.evidence.mimeType,
              b.evidence.sizeBytes,
              storageKey,
              evStatus,
              b.evidence.expiresAt ?? null,
              user.id,
            ]
          );
        }
        if (b.submitNow) {
          await conn.query(
            `INSERT INTO lot_events (id, lot_id, actor_id, event_type, details)
             VALUES ($1, $2, $3, 'submitted', 'Submitted for MedhaVerse material and classification review.')`,
            [randomUUID(), id, user.id]
          );
        }
        await conn.query('COMMIT');
      } catch (err) {
        await conn.query('ROLLBACK');
        throw err;
      } finally {
        conn.release();
      }

      await recordAudit(db, {
        requestId: req.id,
        actor: user,
        organisationId: b.organisationId,
        entityType: 'lot',
        entityId: id,
        action: b.submitNow ? 'created_and_submitted' : 'draft_created',
        details: `Quantity: ${quantityKg} kg (${b.measurementBasis}); category: ${cat.slug}`,
      });
      if (b.submitNow) {
        await enqueueOutbox(db, 'lot.submitted', 'lot', id, {
          organisationId: b.organisationId,
          categorySlug: cat.slug,
        });
      }

      return {
        body: {
          id,
          status: initialStatus,
          quantityKg,
          quantityUnit: 'kg' as const,
          requiresClassificationReview,
        },
      };
    });
  });

  app.patch('/v1/lots/:id', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = idParam.parse(req.params);
    const b = patchLotBody.parse(req.body);

    const existing = (await db.query(`SELECT * FROM lots WHERE id=$1`, [id])).rows[0];
    if (!existing) throw bad(404, 'Lot not found.');

    const mem = await requireMembership(db, user, existing.organisation_id, ['owner', 'operator']);
    await requireOrgNotSuspended(db, existing.organisation_id, false);
    await requireSiteAccess(db, user, existing.organisation_id, mem.role, existing.site_id);

    if (!['draft', 'needs_changes'].includes(existing.status)) {
      throw bad(409, 'Only draft or needs_changes lots can be edited.');
    }
    if (b.version !== undefined && b.version !== Number(existing.version)) {
      throw bad(409, 'Lot was modified by another request. Reload and try again.', 'STALE_VERSION');
    }

    const nextCategory = b.categorySlug ?? existing.category_slug;
    const catRes = await db.query(
      `SELECT slug, requires_expert_review FROM material_categories WHERE slug=$1`,
      [nextCategory]
    );
    if (!catRes.rows.length) {
      throw bad(400, `Invalid material category '${nextCategory}'.`, 'INVALID_CATEGORY');
    }
    const requiresClassification = Boolean(catRes.rows[0].requires_expert_review) || nextCategory === 'unknown';

    const unit = b.unit ?? existing.submitted_unit ?? 'kg';
    const submittedQty = b.quantity ?? Number(existing.submitted_quantity);
    const quantityKg = b.quantity !== undefined || b.unit !== undefined
      ? normaliseQuantityKg(submittedQty, unit)
      : Number(existing.quantity_kg);
    const minQtyKg = b.minQuantityKg ?? Number(existing.min_quantity_kg);
    if (minQtyKg > quantityKg) {
      throw bad(400, 'Minimum order quantity cannot exceed total lot quantity.');
    }

    const updated = await db.query(
      `UPDATE lots SET
        category_slug=$1,
        material=$2,
        origin=$3,
        description=$4,
        measurement_basis=$5,
        submitted_quantity=$6,
        submitted_unit=$7,
        quantity_kg=$8,
        available_kg=$8,
        min_quantity_kg=$9,
        price_per_kg=$10,
        condition=$11,
        availability_window=$12,
        requires_classification_review=$13,
        updated_at=now(),
        version=version+1
       WHERE id=$14 AND version=$15
       RETURNING id, status, version`,
      [
        nextCategory,
        b.material ?? existing.material,
        b.origin ?? existing.origin,
        b.description ?? existing.description,
        b.measurementBasis ?? existing.measurement_basis,
        submittedQty,
        unit,
        quantityKg,
        minQtyKg,
        b.pricePerKg === undefined ? existing.price_per_kg : b.pricePerKg,
        b.condition ?? existing.condition,
        b.availabilityWindow ?? existing.availability_window,
        requiresClassification,
        id,
        Number(existing.version),
      ]
    );
    if (!updated.rows.length) throw bad(409, 'Lot update conflicted with another change.');

    await db.query(
      `INSERT INTO lot_events (id, lot_id, actor_id, event_type, details) VALUES ($1,$2,$3,'updated',$4)`,
      [randomUUID(), id, user.id, 'Updated listing details before review submission.']
    );
    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: existing.organisation_id,
      entityType: 'lot',
      entityId: id,
      action: 'updated',
      details: `Updated lot v${updated.rows[0].version}`,
    });

    return updated.rows[0];
  });

  app.post('/v1/lots/:id/submit', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = idParam.parse(req.params);
    const lot = (
      await db.query(
        `SELECT id, organisation_id, site_id, category_slug, measurement_basis, submitted_quantity, submitted_unit, quantity_kg, status
         FROM lots WHERE id=$1`,
        [id]
      )
    ).rows[0];
    if (!lot) throw bad(404, 'Lot not found.');

    const mem = await requireMembership(db, user, lot.organisation_id, ['owner', 'operator']);
    await requireOrgNotSuspended(db, lot.organisation_id, true);
    await requireSiteAccess(db, user, lot.organisation_id, mem.role, lot.site_id);

    const r = await db.query(
      `UPDATE lots SET status='submitted', updated_at=now(), version=version+1
       WHERE id=$1 AND status IN ('draft', 'needs_changes')
       RETURNING id`,
      [id]
    );
    if (!r.rows.length) {
      throw bad(409, 'Lot cannot be submitted from its current state.');
    }

    await db.query(
      `INSERT INTO lot_events (id, lot_id, actor_id, event_type, details)
       VALUES ($1, $2, $3, 'submitted', 'Submitted for MedhaVerse material and classification review.')`,
      [randomUUID(), id, user.id]
    );
    await enqueueOutbox(db, 'lot.submitted', 'lot', id, {
      organisationId: lot.organisation_id,
      categorySlug: lot.category_slug,
    });
    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: lot.organisation_id,
      entityType: 'lot',
      entityId: id,
      action: 'submitted',
      details: 'Awaiting material and document review',
    });

    return { id, status: 'submitted' };
  });

  app.post('/v1/lots/:id/cancel', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = idParam.parse(req.params);
    const body = z.object({ reason: z.string().trim().min(4).max(400).default('Cancelled by seller') }).parse(req.body ?? {});

    const lot = (await db.query(`SELECT * FROM lots WHERE id=$1`, [id])).rows[0];
    if (!lot) throw bad(404, 'Lot not found.');
    const mem = await requireMembership(db, user, lot.organisation_id, ['owner', 'operator']);
    await requireSiteAccess(db, user, lot.organisation_id, mem.role, lot.site_id);

    const activeOrders = await db.query(
      `SELECT id FROM orders WHERE lot_id=$1 AND status NOT IN ('closed', 'cancelled')`,
      [id]
    );
    if (activeOrders.rows.length) {
      throw bad(409, 'Cannot cancel a lot while active orders are open. Resolve or cancel orders first.');
    }

    const r = await db.query(
      `UPDATE lots SET status='cancelled', available_kg=0, updated_at=now(), version=version+1
       WHERE id=$1 AND status IN ('draft', 'submitted', 'needs_changes', 'published')
       RETURNING id`,
      [id]
    );
    if (!r.rows.length) {
      throw bad(409, 'Lot cannot be cancelled from its current state.');
    }

    await db.query(
      `UPDATE inquiries SET status='declined', decision_reason='Lot cancelled by producer', updated_at=now()
       WHERE lot_id=$1 AND status='pending'`,
      [id]
    );
    await db.query(
      `INSERT INTO lot_events (id, lot_id, actor_id, event_type, details)
       VALUES ($1, $2, $3, 'cancelled', $4)`,
      [randomUUID(), id, user.id, body.reason]
    );
    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: lot.organisation_id,
      entityType: 'lot',
      entityId: id,
      action: 'cancelled',
      details: body.reason,
    });

    return { id, status: 'cancelled' };
  });
}
