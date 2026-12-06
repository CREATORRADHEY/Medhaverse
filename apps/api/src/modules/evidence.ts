import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Database } from '../db/index.js';
import { authenticate, isPlatformReviewer, requireMembership, requireReviewer } from '../auth/policy.js';
import { bad } from './errors.js';
import { recordAudit } from './audit.js';

export const ALLOWED_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/csv',
] as const;

const createEvidenceBody = z.object({
  organisationId: z.string().min(1),
  entityType: z.enum(['organisation', 'lot', 'order', 'epr', 'ledger']),
  entityId: z.string().min(1),
  title: z.string().trim().min(3).max(150),
  docType: z.string().trim().min(2).max(80),
  fileName: z.string().trim().min(3).max(180),
  mimeType: z.string().trim().min(3).max(100),
  sizeBytes: z.number().int().positive().max(10_000_000),
  sha256: z.string().trim().max(128).optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

const idParam = z.object({ id: z.string().min(1) });

export async function isEvidenceExpired(row: { status: string; expires_at?: string | Date | null }): Promise<boolean> {
  if (row.status === 'expired') return true;
  if (!row.expires_at) return false;
  return new Date(row.expires_at).getTime() <= Date.now();
}

export async function registerEvidenceRoutes(
  app: FastifyInstance,
  db: Database,
  options: { demo: boolean }
): Promise<void> {
  app.get('/v1/evidence', async (req) => {
    const user = await authenticate(req, options.demo);
    const q = z
      .object({
        organisationId: z.string().min(1),
        entityType: z.enum(['organisation', 'lot', 'order', 'epr', 'ledger']).optional(),
        entityId: z.string().optional(),
      })
      .parse(req.query);

    const reviewer = await isPlatformReviewer(db, user, options.demo);
    if (!reviewer) {
      await requireMembership(db, user, q.organisationId);
    }

    const params: unknown[] = [q.organisationId];
    const clauses = ['organisation_id = $1'];
    if (q.entityType) {
      params.push(q.entityType);
      clauses.push(`entity_type = $${params.length}`);
    }
    if (q.entityId) {
      params.push(q.entityId);
      clauses.push(`entity_id = $${params.length}`);
    }

    const rows = (
      await db.query(
        `SELECT id, organisation_id AS "organisationId", entity_type AS "entityType",
                entity_id AS "entityId", title, doc_type AS "docType", file_name AS "fileName",
                mime_type AS "mimeType", size_bytes AS "sizeBytes", status,
                expires_at AS "expiresAt", uploaded_by AS "uploadedBy",
                reviewed_by AS "reviewedBy", review_note AS "reviewNote", created_at AS "createdAt"
         FROM evidence_files
         WHERE ${clauses.join(' AND ')}
         ORDER BY created_at DESC LIMIT 100`,
        params
      )
    ).rows;

    const items = await Promise.all(
      rows.map(async (row: Record<string, unknown>) => {
        const expired = await isEvidenceExpired({
          status: String(row.status),
          expires_at: row.expiresAt as string | null,
        });
        return {
          ...row,
          status: expired && row.status !== 'rejected' ? 'expired' : row.status,
          storageMode: options.demo ? 'pilot_metadata_only' : 'private_bucket_required',
        };
      })
    );

    return { items };
  });

  app.post('/v1/evidence', async (req) => {
    const user = await authenticate(req, options.demo);
    const body = createEvidenceBody.parse(req.body);
    await requireMembership(db, user, body.organisationId, ['owner', 'operator', 'buyer', 'compliance']);

    if (!(ALLOWED_MIMES as readonly string[]).includes(body.mimeType)) {
      throw bad(
        400,
        `Unsupported file type '${body.mimeType}'. Allowed types: PDF, JPEG, PNG, WebP, CSV.`,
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

    const isPastExpiry = body.expiresAt ? new Date(body.expiresAt).getTime() <= Date.now() : false;
    const status = isPastExpiry ? 'expired' : 'uploaded';
    const id = randomUUID();
    const safeFileName = body.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `${options.demo ? 'demo' : 'private'}/${body.organisationId}/${body.entityType}/${body.entityId}/${id}-${safeFileName}`;

    await db.query(
      `INSERT INTO evidence_files (
        id, organisation_id, entity_type, entity_id, title, doc_type,
        file_name, mime_type, size_bytes, storage_key, sha256, status, expires_at, uploaded_by
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
      [
        id,
        body.organisationId,
        body.entityType,
        body.entityId,
        body.title,
        body.docType,
        safeFileName,
        body.mimeType,
        body.sizeBytes,
        storageKey,
        body.sha256 ?? null,
        status,
        body.expiresAt ?? null,
        user.id,
      ]
    );

    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: body.organisationId,
      entityType: 'evidence',
      entityId: id,
      action: 'uploaded',
      details: `${body.title} (${status})`,
    });

    return {
      id,
      organisationId: body.organisationId,
      entityType: body.entityType,
      entityId: body.entityId,
      title: body.title,
      docType: body.docType,
      fileName: safeFileName,
      status,
      expiresAt: body.expiresAt ?? null,
      note: options.demo
        ? 'Pilot stores validated document metadata only. Uploaded files are not government verified.'
        : 'Stored in private object storage pending human verification.',
    };
  });

  app.post('/v1/evidence/:id/review', async (req) => {
    const user = await authenticate(req, options.demo);
    await requireReviewer(db, user, options.demo);
    const { id } = idParam.parse(req.params);
    const body = z
      .object({
        decision: z.enum(['verified', 'rejected', 'expired']),
        reason: z.string().trim().min(5).max(500),
      })
      .parse(req.body);

    const updated = await db.query(
      `UPDATE evidence_files
       SET status=$1, reviewed_by=$2, review_note=$3
       WHERE id=$4
       RETURNING id, organisation_id AS "organisationId", status`,
      [body.decision, user.id, body.reason, id]
    );
    if (!updated.rows.length) throw bad(404, 'Evidence record not found.');

    await db.query(
      `INSERT INTO reviews (id, entity_type, entity_id, reviewer_id, decision, reason, is_illustrative_demo)
       VALUES ($1, 'evidence', $2, $3, $4, $5, $6)`,
      [randomUUID(), id, user.id, body.decision, body.reason, options.demo]
    );
    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: updated.rows[0].organisationId,
      entityType: 'evidence',
      entityId: id,
      action: `evidence_${body.decision}`,
      details: body.reason,
    });

    return updated.rows[0];
  });
}
