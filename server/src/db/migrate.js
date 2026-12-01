import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('Missing DATABASE_URL in server/.env');
  process.exit(1);
}

const supabaseDir = path.resolve(__dirname, '../../../supabase');
const files = ['schema.sql', 'rls.sql', 'seed.sql'];

const client = new pg.Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

try {
  await client.connect();
  console.log('[Migrate] Connected to Supabase PostgreSQL');
  for (const file of files) {
    const sql = fs.readFileSync(path.join(supabaseDir, file), 'utf8');
    await client.query(sql);
    console.log(`[Migrate] Executed ${file}`);
  }
  console.log('[Migrate] All Supabase migrations and seed data applied.');
} finally {
  await client.end();
}
