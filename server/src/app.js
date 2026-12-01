import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { getDb } from './db/index.js';
import { isGeminiEnabled } from './agents/geminiClient.js';
import { isEmailEnabled } from './services/emailService.js';
import { isBrightDataEnabled } from './services/brightDataService.js';
import { errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import faqRoutes from './routes/faqRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import shopifyRoutes from './routes/shopifyRoutes.js';
import { getShopifyConfigStatus } from './services/shopifyStorefrontService.js';
import { getLocalUploadsRoot } from './services/storageService.js';

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

  const configuredOrigins = env.clientUrl
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (configuredOrigins.includes('*')) return callback(null, true);
        const cleanOrigin = origin.replace(/\/+$/, '');
        if (
          configuredOrigins.includes(cleanOrigin) ||
          cleanOrigin === 'http://localhost:5173' ||
          cleanOrigin === 'http://localhost:4173' ||
          cleanOrigin.endsWith('.vercel.app')
        ) {
          return callback(null, true);
        }
        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (_req, res) => {
    const db = getDb();
    res.json({
      service: 'SupportX AI API',
      status: 'ok',
      dbMode: db.mode,
      aiEngine: isGeminiEnabled() ? `gemini:${env.geminiModel}` : 'deterministic-fallback',
      emailEnabled: isEmailEnabled(),
      brightDataEnabled: isBrightDataEnabled(),
      shopify: getShopifyConfigStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/tickets', ticketRoutes);
  app.use('/api/faqs', faqRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/shopify', shopifyRoutes);

  const uploadsRoot = getLocalUploadsRoot();
  const staticUploadMiddleware = express.static(uploadsRoot, {
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  });
  app.use('/api/uploads', staticUploadMiddleware);
  app.use('/uploads', staticUploadMiddleware);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use(errorHandler);
  return app;
}
