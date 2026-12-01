import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';

const parseJson = (val, fallback) => {
  if (val === null || val === undefined) return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
};

export function createSqliteAdapter(customPath) {
  const dbPath = customPath || env.sqlitePath;
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');

  const nowIso = () => new Date().toISOString();
  const daysFromNowIso = (days) => new Date(Date.now() + days * 86400000).toISOString();

  const hydrateProduct = (row) =>
    row
      ? {
          ...row,
          price: Number(row.price),
          mrp: Number(row.mrp),
          rating: Number(row.rating),
          is_active: Boolean(row.is_active),
          features: parseJson(row.features, []),
          specs: parseJson(row.specs, {}),
        }
      : null;

  const hydrateMessage = (row) =>
    row
      ? {
          ...row,
          metadata: parseJson(row.metadata, {}),
        }
      : null;

  const hydrateFaq = (row) =>
    row
      ? {
          ...row,
          is_active: Boolean(row.is_active),
          tags: parseJson(row.tags, []),
        }
      : null;

  const hydratePolicy = (row) =>
    row
      ? {
          ...row,
          rules: parseJson(row.rules, {}),
        }
      : null;

  const hydrateRequest = (row) =>
    row
      ? {
          ...row,
          amount: Number(row.amount),
          customer_confirmed: Boolean(row.customer_confirmed),
        }
      : null;

  const attachOrderItems = (order) => {
    if (!order) return null;
    const items = db
      .prepare('SELECT * FROM order_items WHERE order_id = ?')
      .all(order.id)
      .map((i) => ({ ...i, unit_price: Number(i.unit_price), total_price: Number(i.total_price) }));
    return { ...order, total_amount: Number(order.total_amount), items };
  };

  return {
    mode: 'sqlite',
    client: db,

    async init() {
      db.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          full_name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          phone TEXT,
          address TEXT,
          role TEXT NOT NULL DEFAULT 'customer',
          is_verified INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS products (
          id TEXT PRIMARY KEY,
          sku TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          slug TEXT UNIQUE NOT NULL,
          category TEXT NOT NULL,
          brand TEXT NOT NULL,
          description TEXT NOT NULL,
          price REAL NOT NULL,
          mrp REAL NOT NULL,
          stock_quantity INTEGER NOT NULL DEFAULT 0,
          rating REAL NOT NULL DEFAULT 4.5,
          review_count INTEGER NOT NULL DEFAULT 0,
          features TEXT NOT NULL DEFAULT '[]',
          specs TEXT NOT NULL DEFAULT '{}',
          image_url TEXT,
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          order_number TEXT UNIQUE NOT NULL,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          status TEXT NOT NULL DEFAULT 'placed',
          payment_status TEXT NOT NULL DEFAULT 'paid',
          payment_method TEXT NOT NULL DEFAULT 'UPI',
          total_amount REAL NOT NULL,
          shipping_address TEXT NOT NULL,
          tracking_number TEXT,
          carrier TEXT,
          estimated_delivery TEXT,
          delivered_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS order_items (
          id TEXT PRIMARY KEY,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          product_id TEXT NOT NULL REFERENCES products(id),
          product_name TEXT NOT NULL,
          quantity INTEGER NOT NULL,
          unit_price REAL NOT NULL,
          total_price REAL NOT NULL
        );

        CREATE TABLE IF NOT EXISTS conversations (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          session_token TEXT,
          title TEXT NOT NULL DEFAULT 'SupportX Conversation',
          status TEXT NOT NULL DEFAULT 'active',
          last_intent TEXT,
          sentiment TEXT DEFAULT 'neutral',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS messages (
          id TEXT PRIMARY KEY,
          conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
          sender TEXT NOT NULL,
          content TEXT NOT NULL,
          agent_name TEXT,
          metadata TEXT NOT NULL DEFAULT '{}',
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS support_tickets (
          id TEXT PRIMARY KEY,
          ticket_number TEXT UNIQUE NOT NULL,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          order_id TEXT REFERENCES orders(id) ON DELETE SET NULL,
          conversation_id TEXT REFERENCES conversations(id) ON DELETE SET NULL,
          subject TEXT NOT NULL,
          description TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'general',
          priority TEXT NOT NULL DEFAULT 'medium',
          status TEXT NOT NULL DEFAULT 'open',
          assigned_agent_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          ai_summary TEXT,
          escalation_reason TEXT,
          attachment_url TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS return_refund_requests (
          id TEXT PRIMARY KEY,
          request_number TEXT UNIQUE NOT NULL,
          request_type TEXT NOT NULL,
          order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          ticket_id TEXT REFERENCES support_tickets(id) ON DELETE SET NULL,
          reason TEXT NOT NULL,
          amount REAL NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'pending_approval',
          customer_confirmed INTEGER NOT NULL DEFAULT 0,
          reviewed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
          review_notes TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS faqs (
          id TEXT PRIMARY KEY,
          category TEXT NOT NULL,
          question TEXT NOT NULL,
          answer TEXT NOT NULL,
          tags TEXT NOT NULL DEFAULT '[]',
          is_active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS policies (
          id TEXT PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          title TEXT NOT NULL,
          category TEXT NOT NULL,
          content TEXT NOT NULL,
          rules TEXT NOT NULL DEFAULT '{}',
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS agent_audit_logs (
          id TEXT PRIMARY KEY,
          conversation_id TEXT,
          user_id TEXT,
          agent_name TEXT NOT NULL,
          action_name TEXT NOT NULL,
          input_payload TEXT NOT NULL DEFAULT '{}',
          output_summary TEXT,
          status TEXT NOT NULL DEFAULT 'success',
          created_at TEXT NOT NULL
        );
      `);

      // Seed if empty
      const userCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get().cnt;
      if (userCount === 0) {
        this.seedDemoData();
      }
    },

    seedDemoData() {
      const ts = nowIso();
      const passwordHash = bcrypt.hashSync('SupportX@123', 10);

      const insertUser = db.prepare(`
        INSERT INTO users (id, full_name, email, password_hash, phone, address, role, is_verified, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
      `);

      const demoUsers = [
        ['11111111-1111-1111-1111-111111111101', 'Aarav Sharma', 'aarav@customer.com', '+91-9876543210', '42 Indiranagar 100ft Rd, Bengaluru, KA 560038', 'customer'],
        ['11111111-1111-1111-1111-111111111102', 'Priya Nair', 'priya@customer.com', '+91-9811223344', '18 Bandra West, Mumbai, MH 400050', 'customer'],
        ['11111111-1111-1111-1111-111111111103', 'Rohan Verma', 'agent@supportx.ai', '+91-9900112233', 'SupportX Ops Hub, Gurugram, HR 122002', 'support_agent'],
        ['11111111-1111-1111-1111-111111111104', 'Meera Kapoor', 'admin@supportx.ai', '+91-9988776655', 'SupportX HQ, Bengaluru, KA 560001', 'admin'],
      ];
      for (const [id, name, email, phone, addr, role] of demoUsers) {
        insertUser.run(id, name, email, passwordHash, phone, addr, role, ts, ts);
      }

      const insertProduct = db.prepare(`
        INSERT INTO products (id, sku, name, slug, category, brand, description, price, mrp, stock_quantity, rating, review_count, features, specs, image_url, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `);

      const demoProducts = [
        ['22222222-2222-2222-2222-222222222201', 'SX-AUD-101', 'boAt Rockerz 550 ANC Wireless Headphones', 'boat-rockerz-550-anc', 'Audio', 'boAt', 'Over-ear wireless Bluetooth 5.3 headphones with 40dB Hybrid ANC, 50mm drivers, and 45-hour playback.', 2499, 4999, 34, 4.6, 1284, ['40dB Active Noise Cancellation', '45 Hours Battery', 'Bluetooth 5.3', 'ASAP Fast Charge', 'Dual Pairing'], { driver: '50mm', battery: '45h', bluetooth: '5.3', weight: '245g' }, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80'],
        ['22222222-2222-2222-2222-222222222202', 'SX-AUD-102', 'Soundcore Q20i Hybrid ANC Headphones', 'soundcore-q20i-anc', 'Audio', 'Anker Soundcore', 'Hi-Res wireless over-ear headphones with BassUp technology, transparency mode, and multipoint connectivity.', 2899, 5499, 18, 4.8, 940, ['Hi-Res Audio', '40h ANC Playtime', 'Multipoint Bluetooth', 'Memory Foam Earcups', 'App EQ'], { driver: '40mm', battery: '40h ANC / 60h Normal', bluetooth: '5.0', weight: '259g' }, 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=600&q=80'],
        ['22222222-2222-2222-2222-222222222203', 'SX-AUD-103', 'Sony WH-CH720N Noise Cancelling Headphones', 'sony-wh-ch720n', 'Audio', 'Sony', 'Lightweight wireless ANC headphones powered by Sony Integrated Processor V1 with crystal-clear voice pickup.', 8990, 14990, 12, 4.9, 2110, ['Sony V1 Processor ANC', '35 Hours Battery', '192g Ultra Light', 'Multipoint Connection', 'DSEE Upscaling'], { driver: '30mm', battery: '35h', bluetooth: '5.2', weight: '192g' }, 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?auto=format&fit=crop&w=600&q=80'],
        ['22222222-2222-2222-2222-222222222204', 'SX-AUD-104', 'Noise Buds VS104 Pro TWS Earbuds', 'noise-buds-vs104-pro', 'Audio', 'Noise', 'True wireless earbuds with Quad Mic ENC, 40-hour total playtime, and 45ms low-latency gaming mode.', 1499, 3499, 65, 4.4, 3420, ['Quad Mic ENC', '40h Total Playtime', 'Instacharge 10m=150m', 'IPX5 Water Resistant'], { driver: '14.2mm', battery: '40h', bluetooth: '5.3', water_resistance: 'IPX5' }, 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80'],
        ['22222222-2222-2222-2222-222222222205', 'SX-WRB-201', 'Amazfit GTS 4 Mini Smart Watch', 'amazfit-gts-4-mini', 'Wearables', 'Amazfit', 'Ultra-slim AMOLED smartwatch with built-in 5-satellite GPS, 120+ sports modes, and 15-day battery life.', 6999, 10999, 22, 4.7, 780, ['1.65-inch AMOLED', 'Built-in GPS', '15-Day Battery', '5 ATM Waterproof', '24h SpO2 & HR'], { display: '1.65 AMOLED', battery: '15 days', water_resistance: '5 ATM', gps: '5-Satellite' }, 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80'],
        ['22222222-2222-2222-2222-222222222206', 'SX-WRB-202', 'Fire-Boltt Phoenix AMOLED Smartwatch', 'fire-boltt-phoenix-amoled', 'Wearables', 'Fire-Boltt', 'Bluetooth calling smartwatch with stainless steel design, 1.43-inch AMOLED display, and AI voice assistant.', 2199, 7999, 41, 4.3, 1890, ['1.43-inch AMOLED', 'Bluetooth Calling', '110+ Sports Modes', 'IP68 Dust & Water Resistant'], { display: '1.43 AMOLED', battery: '7 days', water_resistance: 'IP68' }, 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=600&q=80'],
        ['22222222-2222-2222-2222-222222222207', 'SX-ACC-301', 'Keychron K2 V2 Wireless Mechanical Keyboard', 'keychron-k2-v2', 'Accessories', 'Keychron', 'Compact 75% hot-swappable wireless mechanical keyboard with Gateron Brown switches for Mac and Windows.', 7499, 8999, 15, 4.9, 612, ['Hot-Swappable', 'Gateron Brown Switches', 'Connects 3 Devices', '4000mAh Battery', 'White Backlight'], { layout: '75%', switches: 'Gateron Brown', connectivity: 'Bluetooth 5.1 / USB-C' }, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80'],
        ['22222222-2222-2222-2222-222222222208', 'SX-ACC-302', 'Logitech MX Master 3S Wireless Mouse', 'logitech-mx-master-3s', 'Accessories', 'Logitech', 'Ergonomic productivity mouse with 8000 DPI Darkfield sensor, quiet clicks, and MagSpeed electromagnetic scroll.', 8995, 10995, 19, 4.9, 1520, ['8000 DPI Track-on-Glass', 'Quiet Clicks', 'MagSpeed Scroll', 'USB-C Quick Charge', '3-Device Flow'], { dpi: '8000', battery: '70 days', connectivity: 'Logi Bolt / Bluetooth' }, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80'],
        ['22222222-2222-2222-2222-222222222209', 'SX-CHG-401', 'Anker 65W GaN Prime 3-Port Fast Charger', 'anker-65w-gan-prime', 'Accessories', 'Anker', 'Compact GaN II 3-port USB-C & USB-A wall charger with PowerIQ 4.0 dynamic power distribution for laptops & phones.', 2799, 4499, 47, 4.8, 530, ['65W GaN II', '2x USB-C + 1x USB-A', 'ActiveShield 2.0', 'Foldable Plug'], { wattage: '65W', ports: '3', tech: 'GaN II' }, 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=600&q=80'],
        ['22222222-2222-2222-2222-222222222210', 'SX-HOM-501', 'Philips Smart Wi-Fi LED Desk Lamp', 'philips-smart-desk-lamp', 'Smart Home', 'Philips', 'EyeComfort stepless dimming desk lamp with tunable warm-to-cool white presets and app/voice control.', 2499, 3495, 0, 4.5, 410, ['Wi-Fi & Voice Control', 'EyeComfort Flicker-Free', 'Stepless Dimming', '2700K-6500K'], { power: '9W LED', connectivity: 'Wi-Fi 2.4GHz', lumens: '800 lm' }, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80'],
      ];

      for (const p of demoProducts) {
        insertProduct.run(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[10], p[11], JSON.stringify(p[12]), JSON.stringify(p[13]), p[14], ts);
      }

      const insertOrder = db.prepare(`
        INSERT INTO orders (id, order_number, user_id, status, payment_status, payment_method, total_amount, shipping_address, tracking_number, carrier, estimated_delivery, delivered_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const insertOrderItem = db.prepare(`
        INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price, total_price)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      insertOrder.run('33333333-3333-3333-3333-333333333301', 'SX-2026-1001', '11111111-1111-1111-1111-111111111101', 'shipped', 'paid', 'UPI', 2499, '42 Indiranagar 100ft Rd, Bengaluru, KA 560038', 'BD-99482710IN', 'BlueDart Express', daysFromNowIso(2), null, daysFromNowIso(-2), ts);
      insertOrderItem.run(uuidv4(), '33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', 'boAt Rockerz 550 ANC Wireless Headphones', 1, 2499, 2499);

      insertOrder.run('33333333-3333-3333-3333-333333333302', 'SX-2026-1002', '11111111-1111-1111-1111-111111111101', 'delivered', 'paid', 'Credit Card', 6999, '42 Indiranagar 100ft Rd, Bengaluru, KA 560038', 'DLV-44219081IN', 'Delhivery Air', daysFromNowIso(-3), daysFromNowIso(-3), daysFromNowIso(-7), ts);
      insertOrderItem.run(uuidv4(), '33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222205', 'Amazfit GTS 4 Mini Smart Watch', 1, 6999, 6999);

      insertOrder.run('33333333-3333-3333-3333-333333333303', 'SX-2026-1003', '11111111-1111-1111-1111-111111111101', 'confirmed', 'paid', 'UPI', 2799, '42 Indiranagar 100ft Rd, Bengaluru, KA 560038', null, 'Pending Dispatch', daysFromNowIso(4), null, daysFromNowIso(-1), ts);
      insertOrderItem.run(uuidv4(), '33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222209', 'Anker 65W GaN Prime 3-Port Fast Charger', 1, 2799, 2799);

      insertOrder.run('33333333-3333-3333-3333-333333333304', 'SX-2026-1004', '11111111-1111-1111-1111-111111111102', 'placed', 'failed', 'Debit Card', 8990, '18 Bandra West, Mumbai, MH 400050', null, 'Pending Payment', daysFromNowIso(5), null, daysFromNowIso(-1), ts);
      insertOrderItem.run(uuidv4(), '33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222203', 'Sony WH-CH720N Noise Cancelling Headphones', 1, 8990, 8990);

      const insertFaq = db.prepare('INSERT INTO faqs (id, category, question, answer, tags, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)');
      const faqs = [
        ['Shipping', 'How long does standard delivery take?', 'Standard delivery takes 3-5 business days across metro cities and 5-7 business days for other pin codes. Express air shipping delivers in 1-2 business days.', ['delivery', 'shipping', 'time']],
        ['Returns', 'What is the return window for electronics?', 'All eligible electronics and accessories can be returned within 7 days of delivery if unused, undamaged, and in original packaging with all accessories.', ['return', '7 days', 'electronics']],
        ['Refunds', 'How long do refunds take after approval?', 'Once our support team approves a refund request and quality check is complete, refunds are credited to the original payment method within 5-7 business days.', ['refund', 'timeline', 'payment']],
        ['Cancellations', 'Can I cancel my order after placing it?', 'Orders in placed or confirmed status (before shipment) can be cancelled with your explicit confirmation. Shipped orders cannot be cancelled directly and must follow the return process upon delivery.', ['cancel', 'order', 'policy']],
        ['Warranty', 'Do products come with an official brand warranty?', 'Yes, all products sold on SupportX carry a 1-year official manufacturer warranty unless stated otherwise on the product page.', ['warranty', 'guarantee', 'repair']],
      ];
      for (const [cat, q, a, tags] of faqs) {
        insertFaq.run(uuidv4(), cat, q, a, JSON.stringify(tags), ts);
      }

      const insertPolicy = db.prepare('INSERT INTO policies (id, slug, title, category, content, rules, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
      insertPolicy.run(uuidv4(), 'return-policy', '7-Day Return & Replacement Policy', 'returns', 'Customers may initiate a return request within 7 calendar days from the delivery date for defective, damaged, or mismatched items. Returned products must include original box, manuals, and invoice.', JSON.stringify({ return_window_days: 7, requires_delivered_status: true, condition: 'unused_or_defective' }), ts);
      insertPolicy.run(uuidv4(), 'cancellation-policy', 'Order Cancellation Policy', 'cancellations', 'Orders can only be cancelled before they are handed over to the courier (statuses: placed, confirmed, packed). Explicit customer confirmation is required before submitting cancellation.', JSON.stringify({ cancellable_statuses: ['placed', 'confirmed', 'packed'], requires_confirmation: true }), ts);
      insertPolicy.run(uuidv4(), 'refund-policy', 'Refund Processing & Approval Policy', 'refunds', 'All refund requests are created in pending_approval status and require authorized human review before funds are disbursed. Approved refunds settle within 5-7 business days to the original UPI/card.', JSON.stringify({ requires_human_approval: true, settlement_business_days: '5-7' }), ts);

      db.prepare(`
        INSERT INTO support_tickets (id, ticket_number, user_id, order_id, subject, description, category, priority, status, ai_summary, escalation_reason, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        '44444444-4444-4444-4444-444444444401',
        'TKT-2026-5001',
        '11111111-1111-1111-1111-111111111102',
        '33333333-3333-3333-3333-333333333304',
        'Payment failed but amount debited for SX-2026-1004',
        'Customer reports debit card charged ₹8,990 while order SX-2026-1004 shows payment failed.',
        'payment_issue',
        'urgent',
        'escalated',
        'Priya Nair reported a payment failure on order SX-2026-1004 (Sony WH-CH720N, ₹8,990) where funds were debited. Escalated immediately per payment failure policy for gateway reconciliation.',
        'Payment failure & potential double-charge requires human finance verification',
        ts,
        ts
      );
    },

    // Users
    async findUserByEmail(email) {
      const row = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)').get(email);
      return row ? { ...row, is_verified: Boolean(row.is_verified) } : null;
    },

    async findUserById(id) {
      const row = db.prepare('SELECT id, full_name, email, phone, address, role, is_verified, created_at, updated_at FROM users WHERE id = ?').get(id);
      return row ? { ...row, is_verified: Boolean(row.is_verified) } : null;
    },

    async createUser(user) {
      const id = uuidv4();
      const ts = nowIso();
      db.prepare(`
        INSERT INTO users (id, full_name, email, password_hash, phone, address, role, is_verified, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, user.full_name, user.email.toLowerCase(), user.password_hash, user.phone || null, user.address || null, user.role || 'customer', user.is_verified === false ? 0 : 1, ts, ts);
      return this.findUserById(id);
    },

    async updateUser(id, patch) {
      const existing = await this.findUserById(id);
      if (!existing) return null;
      const fields = [];
      const values = [];
      for (const key of ['full_name', 'phone', 'address', 'role', 'is_verified']) {
        if (patch[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(key === 'is_verified' ? (patch[key] ? 1 : 0) : patch[key]);
        }
      }
      if (!fields.length) return existing;
      fields.push('updated_at = ?');
      values.push(nowIso(), id);
      db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
      return this.findUserById(id);
    },

    async listUsers() {
      return db
        .prepare('SELECT id, full_name, email, phone, address, role, is_verified, created_at FROM users ORDER BY created_at DESC')
        .all()
        .map((u) => ({ ...u, is_verified: Boolean(u.is_verified) }));
    },

    // Products
    async searchProducts({ query, category, maxPrice, minPrice, inStockOnly, sort } = {}) {
      const where = ['is_active = 1'];
      const params = [];

      if (category && category !== 'all') {
        where.push('LOWER(category) = LOWER(?)');
        params.push(category);
      }
      if (maxPrice !== undefined && maxPrice !== null) {
        where.push('price <= ?');
        params.push(Number(maxPrice));
      }
      if (minPrice !== undefined && minPrice !== null) {
        where.push('price >= ?');
        params.push(Number(minPrice));
      }
      if (inStockOnly) {
        where.push('stock_quantity > 0');
      }
      if (query) {
        const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
        // Match full phrase or meaningful words
        const searchTerm = `%${query.trim().toLowerCase()}%`;
        if (words.length <= 1) {
          where.push('(LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(category) LIKE ? OR LOWER(features) LIKE ?)');
          params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
        } else {
          const wordClauses = words.map(() => '(LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(category) LIKE ? OR LOWER(features) LIKE ?)');
          where.push(`(${wordClauses.join(' AND ')})`);
          for (const w of words) {
            const wt = `%${w}%`;
            params.push(wt, wt, wt, wt, wt);
          }
        }
      }

      let orderBy = 'created_at DESC';
      if (sort === 'price_asc') orderBy = 'price ASC';
      else if (sort === 'price_desc') orderBy = 'price DESC';
      else if (sort === 'rating') orderBy = 'rating DESC';

      const rows = db.prepare(`SELECT * FROM products WHERE ${where.join(' AND ')} ORDER BY ${orderBy}`).all(...params);
      return rows.map(hydrateProduct);
    },

    async getProductById(id) {
      return hydrateProduct(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
    },

    async getProductByIds(ids) {
      if (!ids?.length) return [];
      const placeholders = ids.map(() => '?').join(', ');
      return db.prepare(`SELECT * FROM products WHERE id IN (${placeholders})`).all(...ids).map(hydrateProduct);
    },

    async createProduct(product) {
      const id = uuidv4();
      const ts = nowIso();
      db.prepare(`
        INSERT INTO products (id, sku, name, slug, category, brand, description, price, mrp, stock_quantity, rating, review_count, features, specs, image_url, is_active, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      `).run(
        id,
        product.sku,
        product.name,
        product.slug,
        product.category,
        product.brand,
        product.description,
        product.price,
        product.mrp ?? product.price,
        product.stock_quantity ?? 10,
        product.rating ?? 4.5,
        product.review_count ?? 0,
        JSON.stringify(product.features || []),
        JSON.stringify(product.specs || {}),
        product.image_url || null,
        ts
      );
      return this.getProductById(id);
    },

    async updateProduct(id, patch) {
      const existing = await this.getProductById(id);
      if (!existing) return null;
      const fields = [];
      const values = [];
      for (const key of ['name', 'category', 'brand', 'description', 'price', 'mrp', 'stock_quantity', 'image_url', 'is_active']) {
        if (patch[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(key === 'is_active' ? (patch[key] ? 1 : 0) : patch[key]);
        }
      }
      if (patch.features !== undefined) {
        fields.push('features = ?');
        values.push(JSON.stringify(patch.features));
      }
      if (patch.specs !== undefined) {
        fields.push('specs = ?');
        values.push(JSON.stringify(patch.specs));
      }
      if (!fields.length) return existing;
      values.push(id);
      db.prepare(`UPDATE products SET ${fields.join(', ')} WHERE id = ?`).run(...values);
      return this.getProductById(id);
    },

    // Orders
    async getOrderByNumber(orderNumber) {
      const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)').get(orderNumber.trim());
      return attachOrderItems(row);
    },

    async getOrderById(id) {
      const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
      return attachOrderItems(row);
    },

    async getOrdersByUser(userId) {
      const rows = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(userId);
      return rows.map(attachOrderItems);
    },

    async listAllOrders() {
      const rows = db
        .prepare(`
          SELECT o.*, u.full_name as customer_name, u.email as customer_email
          FROM orders o
          JOIN users u ON o.user_id = u.id
          ORDER BY o.created_at DESC
        `)
        .all();
      return rows.map(attachOrderItems);
    },

    async updateOrder(id, patch) {
      const fields = [];
      const values = [];
      for (const key of ['status', 'payment_status', 'shipping_address', 'tracking_number', 'carrier', 'delivered_at']) {
        if (patch[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(patch[key]);
        }
      }
      if (!fields.length) return this.getOrderById(id);
      fields.push('updated_at = ?');
      values.push(nowIso(), id);
      db.prepare(`UPDATE orders SET ${fields.join(', ')} WHERE id = ?`).run(...values);
      return this.getOrderById(id);
    },

    async createOrder({ order, items }) {
      const id = uuidv4();
      const ts = nowIso();
      db.prepare(`
        INSERT INTO orders (id, order_number, user_id, status, payment_status, payment_method, total_amount, shipping_address, tracking_number, carrier, estimated_delivery, delivered_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        order.order_number,
        order.user_id,
        order.status || 'confirmed',
        order.payment_status || 'paid',
        order.payment_method || 'UPI',
        order.total_amount,
        order.shipping_address,
        order.tracking_number || null,
        order.carrier || 'BlueDart Express',
        order.estimated_delivery || daysFromNowIso(4),
        null,
        ts,
        ts
      );
      const insItem = db.prepare(`
        INSERT INTO order_items (id, order_id, product_id, product_name, quantity, unit_price, total_price)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const item of items) {
        insItem.run(uuidv4(), id, item.product_id, item.product_name, item.quantity, item.unit_price, item.total_price);
      }
      return this.getOrderById(id);
    },

    // Conversations & Messages
    async createConversation(conv) {
      const id = uuidv4();
      const ts = nowIso();
      db.prepare(`
        INSERT INTO conversations (id, user_id, session_token, title, status, last_intent, sentiment, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, conv.user_id || null, conv.session_token || null, conv.title || 'SupportX Conversation', conv.status || 'active', conv.last_intent || null, conv.sentiment || 'neutral', ts, ts);
      return this.getConversationById(id);
    },

    async getConversationById(id) {
      return db.prepare('SELECT * FROM conversations WHERE id = ?').get(id) || null;
    },

    async listConversationsByUser(userId) {
      return db.prepare('SELECT * FROM conversations WHERE user_id = ? ORDER BY updated_at DESC').all(userId);
    },

    async updateConversation(id, patch) {
      const fields = [];
      const values = [];
      for (const key of ['user_id', 'title', 'status', 'last_intent', 'sentiment']) {
        if (patch[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(patch[key]);
        }
      }
      fields.push('updated_at = ?');
      values.push(nowIso(), id);
      db.prepare(`UPDATE conversations SET ${fields.join(', ')} WHERE id = ?`).run(...values);
      return this.getConversationById(id);
    },

    async addMessage(msg) {
      const id = uuidv4();
      const ts = nowIso();
      db.prepare(`
        INSERT INTO messages (id, conversation_id, sender, content, agent_name, metadata, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(id, msg.conversation_id, msg.sender, msg.content, msg.agent_name || null, JSON.stringify(msg.metadata || {}), ts);
      db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(ts, msg.conversation_id);
      return hydrateMessage(db.prepare('SELECT * FROM messages WHERE id = ?').get(id));
    },

    async getMessagesByConversation(conversationId) {
      return db
        .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
        .all(conversationId)
        .map(hydrateMessage);
    },

    // Support Tickets
    async createTicket(ticket) {
      const id = uuidv4();
      const ts = nowIso();
      db.prepare(`
        INSERT INTO support_tickets (id, ticket_number, user_id, order_id, conversation_id, subject, description, category, priority, status, assigned_agent_id, ai_summary, escalation_reason, attachment_url, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        ticket.ticket_number,
        ticket.user_id,
        ticket.order_id || null,
        ticket.conversation_id || null,
        ticket.subject,
        ticket.description,
        ticket.category || 'general',
        ticket.priority || 'medium',
        ticket.status || 'open',
        ticket.assigned_agent_id || null,
        ticket.ai_summary || null,
        ticket.escalation_reason || null,
        ticket.attachment_url || null,
        ts,
        ts
      );
      return this.getTicketById(id);
    },

    async getTicketById(id) {
      return (
        db
          .prepare(`
            SELECT t.*, u.full_name as customer_name, u.email as customer_email, o.order_number, a.full_name as assigned_agent_name
            FROM support_tickets t
            JOIN users u ON t.user_id = u.id
            LEFT JOIN orders o ON t.order_id = o.id
            LEFT JOIN users a ON t.assigned_agent_id = a.id
            WHERE t.id = ?
          `)
          .get(id) || null
      );
    },

    async getTicketByNumber(ticketNumber) {
      return db.prepare('SELECT * FROM support_tickets WHERE UPPER(ticket_number) = UPPER(?)').get(ticketNumber.trim()) || null;
    },

    async listTicketsByUser(userId) {
      return db
        .prepare(`
          SELECT t.*, u.full_name as customer_name, u.email as customer_email, o.order_number, a.full_name as assigned_agent_name
          FROM support_tickets t
          JOIN users u ON t.user_id = u.id
          LEFT JOIN orders o ON t.order_id = o.id
          LEFT JOIN users a ON t.assigned_agent_id = a.id
          WHERE t.user_id = ?
          ORDER BY t.created_at DESC
        `)
        .all(userId);
    },

    async listAllTickets({ status, priority } = {}) {
      const where = ['1=1'];
      const params = [];
      if (status && status !== 'all') {
        where.push('t.status = ?');
        params.push(status);
      }
      if (priority && priority !== 'all') {
        where.push('t.priority = ?');
        params.push(priority);
      }
      return db
        .prepare(`
          SELECT t.*, u.full_name as customer_name, u.email as customer_email, o.order_number, a.full_name as assigned_agent_name
          FROM support_tickets t
          JOIN users u ON t.user_id = u.id
          LEFT JOIN orders o ON t.order_id = o.id
          LEFT JOIN users a ON t.assigned_agent_id = a.id
          WHERE ${where.join(' AND ')}
          ORDER BY t.created_at DESC
        `)
        .all(...params);
    },

    async updateTicket(id, patch) {
      const fields = [];
      const values = [];
      for (const key of ['status', 'priority', 'assigned_agent_id', 'ai_summary', 'escalation_reason', 'attachment_url']) {
        if (patch[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(patch[key]);
        }
      }
      if (!fields.length) return this.getTicketById(id);
      fields.push('updated_at = ?');
      values.push(nowIso(), id);
      db.prepare(`UPDATE support_tickets SET ${fields.join(', ')} WHERE id = ?`).run(...values);
      return this.getTicketById(id);
    },

    // Return, Cancellation & Refund Requests
    async createRequest(reqData) {
      const id = uuidv4();
      const ts = nowIso();
      db.prepare(`
        INSERT INTO return_refund_requests (id, request_number, request_type, order_id, user_id, ticket_id, reason, amount, status, customer_confirmed, reviewed_by, review_notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        reqData.request_number,
        reqData.request_type,
        reqData.order_id,
        reqData.user_id,
        reqData.ticket_id || null,
        reqData.reason,
        reqData.amount ?? 0,
        reqData.status || 'pending_approval',
        reqData.customer_confirmed ? 1 : 0,
        reqData.reviewed_by || null,
        reqData.review_notes || null,
        ts,
        ts
      );
      return this.getRequestById(id);
    },

    async getRequestById(id) {
      return hydrateRequest(db.prepare('SELECT * FROM return_refund_requests WHERE id = ?').get(id));
    },

    async listRequestsByUser(userId) {
      return db
        .prepare(`
          SELECT r.*, o.order_number, o.total_amount, o.status as order_status
          FROM return_refund_requests r
          JOIN orders o ON r.order_id = o.id
          WHERE r.user_id = ?
          ORDER BY r.created_at DESC
        `)
        .all(userId)
        .map(hydrateRequest);
    },

    async listAllRequests({ status, requestType } = {}) {
      const where = ['1=1'];
      const params = [];
      if (status && status !== 'all') {
        where.push('r.status = ?');
        params.push(status);
      }
      if (requestType && requestType !== 'all') {
        where.push('r.request_type = ?');
        params.push(requestType);
      }
      return db
        .prepare(`
          SELECT r.*, u.full_name as customer_name, u.email as customer_email, o.order_number, o.total_amount, o.status as order_status
          FROM return_refund_requests r
          JOIN users u ON r.user_id = u.id
          JOIN orders o ON r.order_id = o.id
          WHERE ${where.join(' AND ')}
          ORDER BY r.created_at DESC
        `)
        .all(...params)
        .map(hydrateRequest);
    },

    async updateRequest(id, patch) {
      const fields = [];
      const values = [];
      for (const key of ['status', 'reviewed_by', 'review_notes', 'customer_confirmed']) {
        if (patch[key] !== undefined) {
          fields.push(`${key} = ?`);
          values.push(key === 'customer_confirmed' ? (patch[key] ? 1 : 0) : patch[key]);
        }
      }
      fields.push('updated_at = ?');
      values.push(nowIso(), id);
      db.prepare(`UPDATE return_refund_requests SET ${fields.join(', ')} WHERE id = ?`).run(...values);
      return this.getRequestById(id);
    },

    // FAQs & Policies
    async searchFaqs(query) {
      if (!query) return this.listFaqs();
      const term = `%${query.trim().toLowerCase()}%`;
      return db
        .prepare('SELECT * FROM faqs WHERE is_active = 1 AND (LOWER(question) LIKE ? OR LOWER(answer) LIKE ? OR LOWER(category) LIKE ? OR LOWER(tags) LIKE ?)')
        .all(term, term, term, term)
        .map(hydrateFaq);
    },

    async listFaqs() {
      return db.prepare('SELECT * FROM faqs WHERE is_active = 1 ORDER BY category ASC').all().map(hydrateFaq);
    },

    async createFaq(faq) {
      const id = uuidv4();
      const ts = nowIso();
      db.prepare('INSERT INTO faqs (id, category, question, answer, tags, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)').run(
        id,
        faq.category,
        faq.question,
        faq.answer,
        JSON.stringify(faq.tags || []),
        ts
      );
      return hydrateFaq(db.prepare('SELECT * FROM faqs WHERE id = ?').get(id));
    },

    async deleteFaq(id) {
      db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
      return true;
    },

    async listPolicies() {
      return db.prepare('SELECT * FROM policies ORDER BY category ASC').all().map(hydratePolicy);
    },

    async getPolicyBySlug(slug) {
      return hydratePolicy(db.prepare('SELECT * FROM policies WHERE slug = ?').get(slug));
    },

    // Agent Audit Logs
    async logAgentAction(entry) {
      const id = uuidv4();
      const ts = nowIso();
      db.prepare(`
        INSERT INTO agent_audit_logs (id, conversation_id, user_id, agent_name, action_name, input_payload, output_summary, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        entry.conversation_id || null,
        entry.user_id || null,
        entry.agent_name,
        entry.action_name,
        JSON.stringify(entry.input_payload || {}),
        entry.output_summary || null,
        entry.status || 'success',
        ts
      );
      return { id, ...entry, created_at: ts };
    },

    async listAuditLogs(limit = 50) {
      return db
        .prepare('SELECT * FROM agent_audit_logs ORDER BY created_at DESC LIMIT ?')
        .all(limit)
        .map((r) => ({ ...r, input_payload: parseJson(r.input_payload, {}) }));
    },
  };
}
