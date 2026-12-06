import { createDatabase } from './db/index.js';
import { buildApp } from './app.js';

const demo = process.env.DEMO_MODE === 'true';
if (demo && process.env.NODE_ENV === 'production') {
  throw new Error('Demo mode must be disabled in production');
}

const database = await createDatabase(demo);
const app = await buildApp(database, { demo });

await app.listen({
  port: Number(process.env.PORT || 4000),
  host: process.env.HOST || (demo ? '0.0.0.0' : '127.0.0.1'),
});

console.log(`MedhaVerse API listening; demo mode: ${demo}`);
