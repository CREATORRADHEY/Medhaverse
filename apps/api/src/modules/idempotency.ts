import { createHash } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Database } from '../db/index.js';
import type { Actor } from '../auth/policy.js';
import { bad } from './errors.js';

export async function withIdempotency<T>(
  db: Database,
  req: FastifyRequest,
  reply: FastifyReply,
  actor: Actor,
  routeKey: string,
  handler: () => Promise<{ statusCode?: number; body: T }>
): Promise<T> {
  const rawKey = req.headers['idempotency-key'];
  const key = typeof rawKey === 'string' ? rawKey.trim() : '';
  if (!key) {
    const res = await handler();
    if (res.statusCode) reply.code(res.statusCode);
    return res.body;
  }

  if (key.length > 128) {
    throw bad(400, 'Idempotency-Key must be 128 characters or fewer.');
  }

  const requestHash = createHash('sha256')
    .update(JSON.stringify(req.body ?? null))
    .digest('hex');

  const existing = await db.query(
    `SELECT request_hash, response_status, response_body
     FROM idempotency_keys
     WHERE idempotency_key=$1 AND actor_id=$2 AND route=$3`,
    [key, actor.id, routeKey]
  );

  if (existing.rows.length) {
    const row = existing.rows[0] as {
      request_hash: string;
      response_status: number;
      response_body: string;
    };
    if (row.request_hash !== requestHash) {
      throw bad(409, 'Idempotency-Key was already used with a different request payload.', 'IDEMPOTENCY_CONFLICT');
    }
    reply.code(row.response_status);
    return JSON.parse(row.response_body) as T;
  }

  const res = await handler();
  const status = res.statusCode ?? 200;
  reply.code(status);

  await db.query(
    `INSERT INTO idempotency_keys (idempotency_key, actor_id, route, request_hash, response_status, response_body)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (idempotency_key, actor_id, route) DO NOTHING`,
    [key, actor.id, routeKey, requestHash, status, JSON.stringify(res.body)]
  );

  return res.body;
}
