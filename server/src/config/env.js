import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });

const hasSupabase = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || 'supportx-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbMode: process.env.DB_MODE || (hasSupabase ? 'supabase' : 'sqlite'),
  sqlitePath: process.env.SQLITE_PATH || path.resolve(__dirname, '../../data/supportx.sqlite'),
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  supabaseStorageBucket: process.env.SUPABASE_STORAGE_BUCKET || 'ticket-attachments',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
  brevoApiKey: process.env.BREVO_API_KEY || '',
  mailFrom: process.env.MAIL_FROM || '',
  mailFromName: process.env.MAIL_FROM_NAME || 'SupportX AI',
  brightDataApiKey: process.env.BRIGHT_DATA_API_KEY || '',
  brightDataZone: process.env.BRIGHT_DATA_ZONE || 'serp_api1',
  shopifyStoreDomain: (process.env.SHOPIFY_STORE_DOMAIN || '').replace(/^https?:\/\//, '').replace(/\/+$/, ''),
  shopifyStorefrontToken: process.env.SHOPIFY_STOREFRONT_TOKEN || '',
  shopifyApiVersion: process.env.SHOPIFY_API_VERSION || '2025-01',
  shopifyUseMockShop: process.env.SHOPIFY_USE_MOCK_SHOP !== 'false',
};
