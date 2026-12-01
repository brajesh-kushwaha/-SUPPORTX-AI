import { env } from '../config/env.js';
import { createSupabaseAdapter } from './supabaseAdapter.js';
import { createSqliteAdapter } from './sqliteAdapter.js';

let activeAdapter = null;

export function getDb() {
  if (!activeAdapter) {
    if (env.dbMode === 'supabase' && env.supabaseUrl && env.supabaseServiceRoleKey) {
      activeAdapter = createSupabaseAdapter();
    } else {
      activeAdapter = createSqliteAdapter();
    }
  }
  return activeAdapter;
}

export async function initDb(customAdapter) {
  if (customAdapter) {
    activeAdapter = customAdapter;
    await activeAdapter.init();
    return activeAdapter;
  }

  const db = getDb();
  try {
    await db.init();
    return db;
  } catch (err) {
    // If DB_MODE wasn't explicitly forced to 'supabase', fall back to local SQLite so dev server remains usable
    if (db.mode === 'supabase' && process.env.DB_MODE !== 'supabase') {
      console.warn(`[SupportX AI] ${err.message}. Falling back to local SQLite database.`);
      activeAdapter = createSqliteAdapter();
      await activeAdapter.init();
      return activeAdapter;
    }
    throw err;
  }
}
