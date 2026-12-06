import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { newDb } from 'pg-mem';
import { seedDemoData, seedReferenceCategories } from './seed.js';

export type Database = Pick<pg.Pool, 'query' | 'connect' | 'end'>;

export async function initSchema(pool: Database, demo: boolean): Promise<void> {
  const schema = await readFile(fileURLToPath(new URL('./schema.sql', import.meta.url)), 'utf8');
  await pool.query(schema);
  if (demo) {
    await seedDemoData(pool);
  } else {
    await seedReferenceCategories(pool);
  }
}

export async function createDatabase(demo: boolean): Promise<Database> {
  let pool: pg.Pool;
  if (demo) {
    const memory = newDb({ autoCreateForeignKeyIndices: true });
    const adapter = memory.adapters.createPg();
    pool = new adapter.Pool() as pg.Pool;
  } else {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL required outside demo mode');
    }
    pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined,
    });
  }
  await initSchema(pool, demo);
  return pool;
}

export async function resetDemoTables(db: Database): Promise<void> {
  const tables = [
    'idempotency_keys',
    'outbox_events',
    'audit_events',
    'epr_assessments',
    'ledger_events',
    'reviews',
    'disputes',
    'handoffs',
    'order_events',
    'orders',
    'inquiries',
    'evidence_files',
    'lot_events',
    'lots',
    'site_assignments',
    'sites',
    'memberships',
    'platform_reviewers',
    'organisations',
    'users',
    'material_categories',
  ];
  for (const table of tables) {
    await db.query(`DELETE FROM ${table}`);
  }
  await seedDemoData(db);
}
