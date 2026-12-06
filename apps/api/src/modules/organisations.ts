import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Database } from '../db/index.js';
import {
  authenticate,
  isPlatformReviewer,
  requireMembership,
  requireReviewer,
} from '../auth/policy.js';
import { bad } from './errors.js';
import { recordAudit, enqueueOutbox } from './audit.js';

const orgBody = z.object({
  name: z.string().trim().min(2).max(150),
  registrationRef: z.string().trim().max(80).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  state: z.string().trim().min(2).max(80).optional(),
});

const siteBody = z.object({
  organisationId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  industrialArea: z.string().trim().max(160).optional(),
});

const inviteBody = z.object({
  actorId: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(160),
  displayName: z.string().trim().min(2).max(120).optional(),
  role: z.enum(['owner', 'operator', 'buyer', 'compliance', 'transport']),
  siteIds: z.array(z.string().min(1)).optional(),
});

const orgIdParam = z.object({ id: z.string().min(1) });

export async function registerOrganisationRoutes(
  app: FastifyInstance,
  db: Database,
  options: { demo: boolean }
): Promise<void> {
  app.get('/v1/me', async (req) => {
    const user = await authenticate(req, options.demo);
    const isReviewer = await isPlatformReviewer(db, user, options.demo);
    const userRow = (
      await db.query(`SELECT display_name, email FROM users WHERE id=$1`, [user.id])
    ).rows[0] as { display_name?: string; email?: string } | undefined;

    const orgRows = isReviewer && user.demo
      ? []
      : (
          await db.query(
            `SELECT o.id, o.name, o.status, o.city, o.state, o.registration_ref AS "registrationRef",
                    o.review_reason AS "reviewReason", m.role, m.status AS "membershipStatus"
             FROM organisations o
             JOIN memberships m ON m.organisation_id = o.id
             WHERE m.actor_id = $1 AND m.status = 'active'
             ORDER BY o.created_at ASC`,
            [user.id]
          )
        ).rows;

    const organisations = await Promise.all(
      (orgRows as Array<Record<string, unknown> & { id: string }>).map(async (org) => {
        const assignments = await db.query(
          `SELECT site_id FROM site_assignments WHERE actor_id=$1 AND organisation_id=$2`,
          [user.id, org.id]
        );
        return {
          ...org,
          assignedSiteIds: assignments.rows.map((r: { site_id: string }) => r.site_id),
        };
      })
    );

    const requestedOrgId =
      typeof req.headers['x-organisation-id'] === 'string'
        ? req.headers['x-organisation-id'].trim()
        : undefined;
    const activeOrganisationId =
      organisations.find((o) => o.id === requestedOrgId)?.id ??
      (organisations[0]?.id as string | undefined) ??
      null;

    return {
      actorId: user.id,
      displayName: userRow?.display_name ?? user.id,
      email: userRow?.email ?? null,
      demo: options.demo,
      isReviewer,
      activeOrganisationId,
      organisations,
    };
  });

  app.get('/v1/organisations/:id', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = orgIdParam.parse(req.params);
    const reviewer = await isPlatformReviewer(db, user, options.demo);
    if (!reviewer) {
      await requireMembership(db, user, id);
    }

    const orgRes = await db.query(
      `SELECT id, name, registration_ref AS "registrationRef", city, state, status,
              review_reason AS "reviewReason", reviewed_by AS "reviewedBy",
              reviewed_at AS "reviewedAt", created_at AS "createdAt"
       FROM organisations WHERE id=$1`,
      [id]
    );
    const org = orgRes.rows[0];
    if (!org) throw bad(404, 'Organisation not found.');

    const sites = (
      await db.query(
        `SELECT id, organisation_id AS "organisationId", name, city, state, industrial_area AS "industrialArea"
         FROM sites WHERE organisation_id=$1 ORDER BY name ASC`,
        [id]
      )
    ).rows;

    const members = (
      await db.query(
        `SELECT m.actor_id AS "actorId", m.role, m.status, m.invited_email AS "invitedEmail",
                u.display_name AS "displayName", u.email
         FROM memberships m
         LEFT JOIN users u ON u.id = m.actor_id
         WHERE m.organisation_id=$1
         ORDER BY m.created_at ASC`,
        [id]
      )
    ).rows;

    const evidence = (
      await db.query(
        `SELECT id, title, doc_type AS "docType", file_name AS "fileName", status,
                expires_at AS "expiresAt", created_at AS "createdAt"
         FROM evidence_files
         WHERE organisation_id=$1 AND entity_type='organisation' AND entity_id=$1
         ORDER BY created_at DESC`,
        [id]
      )
    ).rows;

    return { ...org, sites, members, evidence };
  });

  app.post('/v1/organisations', async (req) => {
    const user = await authenticate(req, options.demo);
    const body = orgBody.parse(req.body);
    const id = randomUUID();
    const initialStatus = body.registrationRef ? 'pending' : 'unverified';

    const conn = await db.connect();
    try {
      await conn.query('BEGIN');
      await conn.query(
        `INSERT INTO users (id, display_name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING`,
        [user.id, user.id]
      );
      await conn.query(
        `INSERT INTO organisations (id, name, registration_ref, city, state, status)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          id,
          body.name,
          body.registrationRef ?? null,
          body.city ?? 'Jaipur',
          body.state ?? 'Rajasthan',
          initialStatus,
        ]
      );
      await conn.query(
        `INSERT INTO memberships (actor_id, organisation_id, role, status) VALUES ($1, $2, $3, 'active')`,
        [user.id, id, 'owner']
      );
      await conn.query('COMMIT');
    } catch (error) {
      await conn.query('ROLLBACK');
      throw error;
    } finally {
      conn.release();
    }

    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: id,
      entityType: 'organisation',
      entityId: id,
      action: 'created',
      details: `${body.name} (${initialStatus})`,
    });

    return {
      id,
      name: body.name,
      status: initialStatus,
      city: body.city ?? 'Jaipur',
      state: body.state ?? 'Rajasthan',
    };
  });

  app.post('/v1/organisations/:id/submit-verification', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = orgIdParam.parse(req.params);
    await requireMembership(db, user, id, ['owner']);

    const updated = await db.query(
      `UPDATE organisations
       SET status='pending', review_reason='Submitted for internal marketplace review (not government accreditation).'
       WHERE id=$1 AND status IN ('unverified', 'needs_changes')
       RETURNING id, name, status`,
      [id]
    );
    if (!updated.rows.length) {
      throw bad(409, 'Organisation cannot be submitted for verification from its current status.');
    }

    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: id,
      entityType: 'organisation',
      entityId: id,
      action: 'verification_submitted',
      details: 'Submitted for internal marketplace verification.',
    });

    return updated.rows[0];
  });

  app.post('/v1/organisations/:id/invites', async (req) => {
    const user = await authenticate(req, options.demo);
    const { id } = orgIdParam.parse(req.params);
    await requireMembership(db, user, id, ['owner']);
    const body = inviteBody.parse(req.body);

    const orgRes = await db.query(`SELECT status FROM organisations WHERE id=$1`, [id]);
    if (!orgRes.rows.length) throw bad(404, 'Organisation not found.');
    if (orgRes.rows[0].status === 'suspended') {
      throw bad(403, 'Cannot invite users while organisation is suspended.');
    }

    const memberActorId = body.actorId || `user-${randomUUID().slice(0, 8)}`;
    const conn = await db.connect();
    try {
      await conn.query('BEGIN');
      await conn.query(
        `INSERT INTO users (id, email, display_name)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET email = COALESCE(users.email, EXCLUDED.email)`,
        [memberActorId, body.email, body.displayName || body.email]
      );
      await conn.query(
        `INSERT INTO memberships (actor_id, organisation_id, role, status, invited_by, invited_email)
         VALUES ($1, $2, $3, 'active', $4, $5)
         ON CONFLICT (actor_id, organisation_id)
         DO UPDATE SET role = EXCLUDED.role, status = 'active'`,
        [memberActorId, id, body.role, user.id, body.email]
      );

      if (body.siteIds?.length) {
        for (const siteId of body.siteIds) {
          const siteCheck = await conn.query(
            `SELECT id FROM sites WHERE id=$1 AND organisation_id=$2`,
            [siteId, id]
          );
          if (!siteCheck.rows.length) {
            throw bad(400, `Site ${siteId} does not belong to this organisation.`);
          }
          await conn.query(
            `INSERT INTO site_assignments (actor_id, organisation_id, site_id)
             VALUES ($1, $2, $3) ON CONFLICT (actor_id, organisation_id, site_id) DO NOTHING`,
            [memberActorId, id, siteId]
          );
        }
      }
      await conn.query('COMMIT');
    } catch (error) {
      await conn.query('ROLLBACK');
      throw error;
    } finally {
      conn.release();
    }

    await enqueueOutbox(db, 'membership.invited', 'organisation', id, {
      actorId: memberActorId,
      email: body.email,
      role: body.role,
    });
    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: id,
      entityType: 'membership',
      entityId: `${id}:${memberActorId}`,
      action: 'invited',
      details: `Added ${body.email} as ${body.role}`,
    });

    return {
      actorId: memberActorId,
      organisationId: id,
      email: body.email,
      role: body.role,
      siteIds: body.siteIds ?? [],
      status: 'active',
    };
  });

  app.get('/v1/sites', async (req) => {
    const user = await authenticate(req, options.demo);
    const q = z.object({ organisationId: z.string().min(1) }).parse(req.query);
    const reviewer = await isPlatformReviewer(db, user, options.demo);
    let memberRole: string | null = null;
    if (!reviewer) {
      memberRole = (await requireMembership(db, user, q.organisationId)).role;
    }

    const sites = (
      await db.query(
        `SELECT id, organisation_id AS "organisationId", name, city, state, industrial_area AS "industrialArea"
         FROM sites WHERE organisation_id=$1 ORDER BY name ASC`,
        [q.organisationId]
      )
    ).rows;

    if (memberRole === 'operator') {
      const assigned = (
        await db.query(
          `SELECT site_id FROM site_assignments WHERE actor_id=$1 AND organisation_id=$2`,
          [user.id, q.organisationId]
        )
      ).rows.map((r: { site_id: string }) => r.site_id);
      return {
        items: sites.map((s: Record<string, unknown>) => ({
          ...s,
          assigned: assigned.includes(String(s.id)),
        })),
      };
    }

    return {
      items: sites.map((s: Record<string, unknown>) => ({ ...s, assigned: true })),
    };
  });

  app.post('/v1/sites', async (req) => {
    const user = await authenticate(req, options.demo);
    const b = siteBody.parse(req.body);
    await requireMembership(db, user, b.organisationId, ['owner']);
    const id = randomUUID();
    await db.query(
      `INSERT INTO sites (id, organisation_id, name, city, state, industrial_area)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, b.organisationId, b.name, b.city, b.state, b.industrialArea ?? null]
    );
    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: b.organisationId,
      entityType: 'site',
      entityId: id,
      action: 'created',
      details: `${b.name} (${b.city}, ${b.state})`,
    });
    return { id, ...b };
  });

  app.post('/v1/review/organisations/:id', async (req) => {
    // Alias handled in review.ts too if needed; keep review.ts canonical
    const user = await authenticate(req, options.demo);
    await requireReviewer(db, user, options.demo);
    const { id } = orgIdParam.parse(req.params);
    const body = z
      .object({
        decision: z.enum(['verified', 'needs_changes', 'suspended', 'pending']),
        reason: z.string().trim().min(8).max(500),
      })
      .parse(req.body);

    const updated = await db.query(
      `UPDATE organisations
       SET status=$1, review_reason=$2, reviewed_by=$3, reviewed_at=now()
       WHERE id=$4
       RETURNING id, name, status, review_reason AS "reviewReason"`,
      [body.decision, body.reason, user.id, id]
    );
    if (!updated.rows.length) throw bad(404, 'Organisation not found.');

    await db.query(
      `INSERT INTO reviews (id, entity_type, entity_id, reviewer_id, decision, reason, is_illustrative_demo)
       VALUES ($1, 'organisation', $2, $3, $4, $5, $6)`,
      [randomUUID(), id, user.id, body.decision, body.reason, options.demo]
    );
    await recordAudit(db, {
      requestId: req.id,
      actor: user,
      organisationId: id,
      entityType: 'organisation',
      entityId: id,
      action: `status_${body.decision}`,
      details: body.reason,
    });
    return updated.rows[0];
  });
}
