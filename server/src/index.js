import { env } from './config/env.js';
import { initDb } from './db/index.js';
import { createApp } from './app.js';

async function start() {
  const db = await initDb();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`[SupportX AI] Server listening on http://localhost:${env.port} (DB: ${db.mode})`);
  });
}

start().catch((err) => {
  console.error('[SupportX AI] Fatal startup error:', err);
  process.exit(1);
});
