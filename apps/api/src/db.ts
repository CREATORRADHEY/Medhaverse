import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { newDb } from 'pg-mem';

export type Database = Pick<pg.Pool, 'query' | 'connect' | 'end'>;

export async function createDatabase(demo: boolean): Promise<Database> {
  let pool: pg.Pool;
  if (demo) {
    const memory = newDb({ autoCreateForeignKeyIndices: true });
    const adapter = memory.adapters.createPg();
    pool = new adapter.Pool() as pg.Pool;
  } else {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL required outside demo mode');
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10, ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined });
  }
  const schema = await readFile(fileURLToPath(new URL('./schema.sql', import.meta.url)), 'utf8');
  await pool.query(schema);
  if (demo) {
    await pool.query("INSERT INTO organisations (id,name,status) VALUES ('producer','Aravali Packaging Works','verified'),('buyer','Pink City Paper Recyclers','verified')");
    await pool.query("INSERT INTO memberships (actor_id,organisation_id,role) VALUES ('demo-producer','producer','owner'),('demo-buyer','buyer','buyer')");
    await pool.query("INSERT INTO sites (id,organisation_id,name,city,state) VALUES ('jaipur','producer','Sitapura Unit','Jaipur','Rajasthan')");
    await pool.query("INSERT INTO lots (id,organisation_id,site_id,material,description,quantity_kg,available_kg,price_per_kg,condition,status) VALUES ('sample-lot','producer','jaipur','Corrugated cardboard','Clean corrugated offcuts from packaging operations. Illustrative demo material; classification and permissions require review.',1200,1200,12,'Dry, sorted','published')");
  }
  return pool;
}
