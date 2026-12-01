import fs from 'node:fs';
import path from 'node:path';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import { getDb } from '../db/index.js';

export async function uploadTicketAttachment(file, userId) {
  if (!file) return null;
  const db = getDb();
  const ext = path.extname(file.originalname || '') || '.bin';
  const filePath = `${userId}/${uuidv4()}${ext}`;

  if (db.mode === 'supabase') {
    const { error } = await db.client.storage
      .from(env.supabaseStorageBucket)
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });
    if (error) {
      throw new Error(`Supabase storage upload failed: ${error.message}`);
    }
    return `supabase://${env.supabaseStorageBucket}/${filePath}`;
  }

  // Local fallback storage when running in sqlite mode
  const uploadDir = path.resolve(path.dirname(env.sqlitePath), 'uploads', userId);
  fs.mkdirSync(uploadDir, { recursive: true });
  const localName = `${uuidv4()}${ext}`;
  fs.writeFileSync(path.join(uploadDir, localName), file.buffer);
  return `/uploads/${userId}/${localName}`;
}
