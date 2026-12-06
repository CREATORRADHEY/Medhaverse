import type { FastifyRequest } from 'fastify';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Database } from '../db/index.js';
import { bad } from '../modules/errors.js';

export type DemoRole = 'producer' | 'operator' | 'buyer' | 'compliance' | 'reviewer';
export type MembershipRole = 'owner' | 'operator' | 'buyer' | 'compliance' | 'transport';

export type Actor = {
  id: string;
  demo: boolean;
  demoRole?: DemoRole;
};

export async function authenticate(request: FastifyRequest, demo: boolean): Promise<Actor> {
  if (demo) {
    const id = request.headers['x-demo-actor'];
    if (
      id === 'producer' ||
      id === 'operator' ||
      id === 'buyer' ||
      id === 'compliance' ||
      id === 'reviewer'
    ) {
      return { id: `demo-${id}`, demo: true, demoRole: id };
    }
    throw bad(401, 'Select a demo role.');
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  if (!supabaseUrl) throw new Error('SUPABASE_URL required outside demo mode');
  const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw bad(401, 'Authentication required.');
  try {
    const base = supabaseUrl.replace(/\/$/, '');
    const keys = createRemoteJWKSet(new URL(`${base}/auth/v1/.well-known/jwks.json`));
    const { payload } = await jwtVerify(token, keys, {
      issuer: `${base}/auth/v1`,
      audience: 'authenticated',
    });
    if (!payload.sub) throw new Error('Missing subject');
    return { id: payload.sub, demo: false };
  } catch {
    throw bad(401, 'Invalid or expired session.');
  }
}

export async function requireMembership(
  db: Database,
  user: Actor,
  orgId: string,
  allowedRoles?: MembershipRole[]
): Promise<{ role: MembershipRole; status: string }> {
  const result = await db.query(
    `SELECT role, status FROM memberships WHERE actor_id=$1 AND organisation_id=$2`,
    [user.id, orgId]
  );
  const record = result.rows[0] as { role: MembershipRole; status: string } | undefined;
  if (!record || record.status !== 'active') {
    throw bad(403, 'Not permitted for this organisation.');
  }
  if (allowedRoles && !allowedRoles.includes(record.role)) {
    throw bad(403, `Role '${record.role}' is not permitted for this action.`);
  }
  return record;
}

export async function requireOrgNotSuspended(
  db: Database,
  orgId: string,
  requireVerified = false
): Promise<{ id: string; name: string; status: string }> {
  const res = await db.query(`SELECT id, name, status FROM organisations WHERE id=$1`, [orgId]);
  const org = res.rows[0] as { id: string; name: string; status: string } | undefined;
  if (!org) throw bad(404, 'Organisation not found.');
  if (org.status === 'suspended') {
    throw bad(403, 'Organisation is suspended and cannot perform trading actions.', 'ORG_SUSPENDED');
  }
  if (requireVerified && org.status !== 'verified') {
    throw bad(
      403,
      `Organisation must be verified before trading (current status: ${org.status}).`,
      'ORG_NOT_VERIFIED'
    );
  }
  return org;
}

export async function requireSiteAccess(
  db: Database,
  user: Actor,
  orgId: string,
  role: MembershipRole,
  siteId: string
): Promise<void> {
  const siteRes = await db.query(`SELECT id FROM sites WHERE id=$1 AND organisation_id=$2`, [
    siteId,
    orgId,
  ]);
  if (!siteRes.rows.length) {
    throw bad(400, 'Site does not belong to this organisation.');
  }
  if (role === 'operator') {
    const assigned = await db.query(
      `SELECT site_id FROM site_assignments WHERE actor_id=$1 AND organisation_id=$2 AND site_id=$3`,
      [user.id, orgId, siteId]
    );
    if (!assigned.rows.length) {
      throw bad(403, 'Site operator is not assigned to this site.', 'SITE_ACCESS_DENIED');
    }
  }
}

export async function isPlatformReviewer(db: Database, user: Actor, demo: boolean): Promise<boolean> {
  if (demo && user.id === 'demo-reviewer') return true;
  const result = await db.query(
    `SELECT actor_id FROM platform_reviewers WHERE actor_id=$1 AND active=true`,
    [user.id]
  );
  return result.rows.length > 0;
}

export async function requireReviewer(db: Database, user: Actor, demo: boolean): Promise<void> {
  const ok = await isPlatformReviewer(db, user, demo);
  if (!ok) {
    throw bad(403, 'Reviewer permission required.');
  }
}
