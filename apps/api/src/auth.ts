import type { FastifyRequest } from 'fastify';
import { createRemoteJWKSet, jwtVerify } from 'jose';

export type Actor = { id: string; demo: boolean };

export async function authenticate(request: FastifyRequest, demo: boolean): Promise<Actor> {
  if (demo) {
    const id = request.headers['x-demo-actor'];
    if (id === 'producer' || id === 'buyer' || id === 'reviewer') return { id: `demo-${id}`, demo: true };
    throw Object.assign(new Error('Select a demo role.'), { statusCode: 401 });
  }
  const supabaseUrl = process.env.SUPABASE_URL;
  if (!supabaseUrl) throw new Error('SUPABASE_URL required outside demo mode');
  const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw Object.assign(new Error('Authentication required.'), { statusCode: 401 });
  try {
    const base = supabaseUrl.replace(/\/$/, '');
    const keys = createRemoteJWKSet(new URL(`${base}/auth/v1/.well-known/jwks.json`));
    const { payload } = await jwtVerify(token, keys, { issuer: `${base}/auth/v1`, audience: 'authenticated' });
    if (!payload.sub) throw new Error('Missing subject');
    return { id: payload.sub, demo: false };
  } catch {
    throw Object.assign(new Error('Invalid or expired session.'), { statusCode: 401 });
  }
}
