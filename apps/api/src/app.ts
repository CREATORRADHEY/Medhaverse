import { randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { ZodError } from 'zod';
import { resetDemoTables, type Database } from './db/index.js';
import { AppError, bad } from './modules/errors.js';
import { registerOrganisationRoutes } from './modules/organisations.js';
import { registerEvidenceRoutes } from './modules/evidence.js';
import { registerLotRoutes } from './modules/lots.js';
import { registerExchangeRoutes } from './modules/exchanges.js';
import { registerReviewRoutes } from './modules/review.js';
import { registerLedgerRoutes } from './modules/ledger.js';
import { registerEprRoutes } from './modules/epr.js';
import { registerDashboardRoutes } from './modules/dashboard.js';

export async function buildApp(db: Database, options: { demo: boolean }) {
  const app = Fastify({
    logger: false,
    genReqId: (req) => {
      const incoming = req.headers['x-request-id'];
      return typeof incoming === 'string' && incoming.trim().length > 0 && incoming.length <= 64
        ? incoming.trim()
        : randomUUID();
    },
  });

  await app.register(cors, {
    origin: options.demo ? true : process.env.WEB_ORIGIN || false,
    allowedHeaders: [
      'content-type',
      'authorization',
      'x-demo-actor',
      'x-organisation-id',
      'idempotency-key',
      'x-request-id',
    ],
    exposedHeaders: ['x-request-id'],
  });

  app.addHook('onSend', async (req, reply) => {
    reply.header('x-request-id', req.id);
  });

  app.setErrorHandler((err, req, reply) => {
    reply.header('x-request-id', req.id);
    if (err instanceof ZodError) {
      return reply.code(400).send({
        code: 'BAD_INPUT',
        message: err.issues.map((x) => `${x.path.join('.') || 'input'}: ${x.message}`).join('; '),
        requestId: req.id,
        details: err.issues,
      });
    }
    if (err instanceof AppError) {
      return reply.code(err.statusCode).send({
        code: err.code,
        message: err.message,
        requestId: req.id,
        ...(err.details !== undefined ? { details: err.details } : {}),
      });
    }
    const apiError = err as Error & { statusCode?: number; code?: string };
    const status = apiError.statusCode || 500;
    return reply.code(status).send({
      code: status === 500 ? 'SERVER_ERROR' : apiError.code || 'REQUEST_ERROR',
      message: status === 500 ? 'Unexpected server error.' : apiError.message,
      requestId: req.id,
    });
  });

  app.get('/health', async () => ({
    ok: true,
    demo: options.demo,
    timestamp: new Date().toISOString(),
  }));

  app.post('/v1/demo/reset', async () => {
    if (!options.demo) {
      throw bad(403, 'Demo reset is disabled outside demo mode.');
    }
    await resetDemoTables(db);
    return { ok: true, resetAt: new Date().toISOString() };
  });

  await registerOrganisationRoutes(app, db, options);
  await registerEvidenceRoutes(app, db, options);
  await registerLotRoutes(app, db, options);
  await registerExchangeRoutes(app, db, options);
  await registerReviewRoutes(app, db, options);
  await registerLedgerRoutes(app, db, options);
  await registerEprRoutes(app, db, options);
  await registerDashboardRoutes(app, db, options);

  return app;
}
