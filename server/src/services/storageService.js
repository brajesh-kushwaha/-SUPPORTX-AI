import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import { getDb } from '../db/index.js';
import { AppError } from '../middleware/errorHandler.js';

export const MAX_TICKET_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_TICKET_ATTACHMENT_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

export function getLocalUploadsRoot() {
  if (!env.sqlitePath || env.sqlitePath === ':memory:') {
    return path.resolve(os.tmpdir(), 'supportx-uploads');
  }
  return path.resolve(path.dirname(env.sqlitePath), 'uploads');
}

export function validateAttachmentFile(file) {
  if (!file) return;
  if (!ALLOWED_TICKET_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
    throw new AppError(
      'Unsupported attachment format. Only PNG, JPG, WEBP, GIF images and PDF files are allowed.',
      400
    );
  }
  if (file.size > MAX_TICKET_ATTACHMENT_BYTES) {
    throw new AppError('Attachment exceeds the 5 MB maximum file size limit.', 400);
  }
}

export async function uploadTicketAttachment(file, userId) {
  if (!file) return null;
  validateAttachmentFile(file);

  const db = getDb();
  const ext = path.extname(file.originalname || '') || (file.mimetype === 'application/pdf' ? '.pdf' : '.png');
  const filePath = `${userId}/${uuidv4()}${ext}`;

  if (db.mode === 'supabase') {
    if (!env.supabaseStorageBucket) {
      throw new AppError('Attachment storage bucket is not configured on the server.', 503);
    }
    const { error } = await db.client.storage
      .from(env.supabaseStorageBucket)
      .upload(filePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });
    if (error) {
      throw new AppError(`Attachment upload failed: ${error.message}`, 502);
    }
    return `supabase://${env.supabaseStorageBucket}/${filePath}`;
  }

  // Local disk storage when running in SQLite mode
  const uploadDir = path.resolve(getLocalUploadsRoot(), userId);
  fs.mkdirSync(uploadDir, { recursive: true });
  const localName = `${uuidv4()}${ext}`;
  fs.writeFileSync(path.join(uploadDir, localName), file.buffer);
  return `/api/uploads/${userId}/${localName}`;
}
