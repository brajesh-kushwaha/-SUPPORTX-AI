import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { initDb } from '../src/db/index.js';
import { createSqliteAdapter } from '../src/db/sqliteAdapter.js';
import { createApp } from '../src/app.js';

let server;
let baseUrl;
let aaravToken;
let priyaToken;
let adminToken;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
}

describe('SupportX AI Backend & Multi-Agent System', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    await initDb(createSqliteAdapter(':memory:'));
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    const aaravLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'aarav@customer.com', password: 'SupportX@123' },
    });
    aaravToken = aaravLogin.data.token;

    const priyaLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'priya@customer.com', password: 'SupportX@123' },
    });
    priyaToken = priyaLogin.data.token;

    const adminLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@supportx.ai', password: 'SupportX@123' },
    });
    adminToken = adminLogin.data.token;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('health endpoint reports ok and real sqlite database', async () => {
    const res = await api('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.dbMode, 'sqlite');
  });

  it('Agent 5 (Sales Assistant): recommends real wireless headphones under ₹3,000', async () => {
    const res = await api('/api/chat/message', {
      method: 'POST',
      body: { message: 'I need wireless headphones under ₹3,000' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.understanding.intent, 'product_recommendation');
    assert.equal(res.data.agent, 'Sales Assistant Agent');
    assert.ok(res.data.data.products.length >= 2);
    for (const p of res.data.data.products) {
      assert.ok(p.price <= 3000, `Expected price <= 3000, got ${p.price}`);
    }
  });

  it('Agent 2 (Data Retrieval): checks order status with authentication & ownership verification', async () => {
    // Unauthenticated attempt should ask for sign-in
    const guestRes = await api('/api/chat/message', {
      method: 'POST',
      body: { message: 'Where is my order SX-2026-1001?' },
    });
    assert.equal(guestRes.status, 200);
    assert.equal(guestRes.data.requiresAuth, true);

    // Aarav owns SX-2026-1001
    const ownerRes = await api('/api/chat/message', {
      method: 'POST',
      token: aaravToken,
      body: { message: 'Where is my order SX-2026-1001?' },
    });
    assert.equal(ownerRes.status, 200);
    assert.equal(ownerRes.data.agent, 'Data Retrieval Agent');
    assert.equal(ownerRes.data.data.order.order_number, 'SX-2026-1001');
    assert.equal(ownerRes.data.data.order.status, 'shipped');

    // Priya must NOT see Aarav's order SX-2026-1001
    const otherRes = await api('/api/orders/SX-2026-1001', { token: priyaToken });
    assert.equal(otherRes.status, 403);
  });

  it('Agent 3 (Action Execution): enforces confirmation before order cancellation and blocks shipped cancellation', async () => {
    // Trying to cancel shipped order SX-2026-1001 is blocked by policy
    const shippedCancel = await api('/api/orders/SX-2026-1001/cancel', {
      method: 'POST',
      token: aaravToken,
      body: { reason: 'Changed my mind', confirmed: true },
    });
    assert.equal(shippedCancel.status, 400);

    // Confirmed order SX-2026-1003 first asks for explicit confirmation via chat
    const step1 = await api('/api/chat/message', {
      method: 'POST',
      token: aaravToken,
      body: { message: 'Please cancel my order SX-2026-1003' },
    });
    assert.equal(step1.status, 200);
    assert.ok(step1.data.pendingConfirmation);
    assert.equal(step1.data.pendingConfirmation.orderNumber, 'SX-2026-1003');

    // Explicit customer confirmation submits cancellation request in pending_approval
    const step2 = await api('/api/chat/message', {
      method: 'POST',
      token: aaravToken,
      body: {
        conversationId: step1.data.conversation.id,
        message: 'Confirm cancellation of SX-2026-1003',
        confirmAction: {
          type: 'cancellation',
          orderNumber: 'SX-2026-1003',
          reason: 'Ordered by mistake',
          confirmed: true,
        },
      },
    });
    assert.equal(step2.status, 200);
    assert.equal(step2.data.data.request.status, 'pending_approval');
    assert.equal(step2.data.data.order.status, 'cancellation_requested');
  });

  it('Agent 3 & Admin Approval: refund requests stay pending_approval until admin approves', async () => {
    const refundRes = await api('/api/chat/message', {
      method: 'POST',
      token: aaravToken,
      body: { message: 'I want a refund for order SX-2026-1002 because the strap is loose' },
    });
    assert.equal(refundRes.status, 200);
    assert.equal(refundRes.data.data.request.status, 'pending_approval');
    const requestId = refundRes.data.data.request.id;

    // Customer cannot access admin approval endpoints
    const forbidden = await api(`/api/admin/requests/${requestId}/review`, {
      method: 'POST',
      token: aaravToken,
      body: { decision: 'approved' },
    });
    assert.equal(forbidden.status, 403);

    // Admin approves refund request
    const approved = await api(`/api/admin/requests/${requestId}/review`, {
      method: 'POST',
      token: adminToken,
      body: { decision: 'approved', review_notes: 'Verified and approved' },
    });
    assert.equal(approved.status, 200);
    assert.equal(approved.data.request.status, 'approved');
  });

  it('Agent 4 (Escalation Agent): escalates angry/human/payment disputes and generates summary ticket', async () => {
    const escRes = await api('/api/chat/message', {
      method: 'POST',
      token: priyaToken,
      body: { message: 'This is unacceptable! My payment failed for SX-2026-1004, connect me to a human agent now!' },
    });
    assert.equal(escRes.status, 200);
    assert.equal(escRes.data.agent, 'Escalation Agent');
    assert.equal(escRes.data.escalated, true);
    assert.equal(escRes.data.data.ticket.status, 'escalated');
    assert.ok(escRes.data.data.ticket.ai_summary.length > 20);

    // Verify escalated ticket is visible in Admin Queue with conversation history
    const ticketDetail = await api(`/api/tickets/${escRes.data.data.ticket.id}`, {
      token: adminToken,
    });
    assert.equal(ticketDetail.status, 200);
    assert.equal(ticketDetail.data.ticket.status, 'escalated');
    assert.ok(ticketDetail.data.messages.length >= 1);
  });

  it('Order Placement: authenticated customer can place an order and decrement real product stock', async () => {
    const prodRes = await api('/api/products?q=boAt');
    const product = prodRes.data.products[0];
    const initialStock = product.stock_quantity;

    const orderRes = await api('/api/orders', {
      method: 'POST',
      token: aaravToken,
      body: {
        productId: product.id,
        quantity: 1,
        shippingAddress: '42 Indiranagar 100ft Rd, Bengaluru',
        paymentMethod: 'UPI',
        confirmed: true,
      },
    });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.data.order.status, 'confirmed');
    assert.equal(orderRes.data.order.items[0].product_id, product.id);

    const updatedProd = await api(`/api/products/${product.id}`);
    assert.equal(updatedProd.data.product.stock_quantity, initialStock - 1);
  });

  it('Shopify Storefront API: reports configuration status cleanly', async () => {
    const statusRes = await api('/api/shopify/status');
    assert.equal(statusRes.status, 200);
    assert.ok(['shopify_storefront', 'mock_shop', 'disabled'].includes(statusRes.data.mode));
  });

  it('Support Tickets: validates fields, order ownership, attachments, and persists tickets in DB', async () => {
    // 1. Reject empty subject
    const emptySubj = await api('/api/tickets', {
      method: 'POST',
      token: aaravToken,
      body: { subject: '  ', description: 'Valid issue description here' },
    });
    assert.equal(emptySubj.status, 400);

    // 2. Reject empty description
    const emptyDesc = await api('/api/tickets', {
      method: 'POST',
      token: aaravToken,
      body: { subject: 'Valid Subject', description: '' },
    });
    assert.equal(emptyDesc.status, 400);

    // 3. Reject invalid / unowned Order ID
    const invalidOrd = await api('/api/tickets', {
      method: 'POST',
      token: aaravToken,
      body: {
        subject: 'Damaged box arrived',
        description: 'Outer packaging was torn upon delivery.',
        orderNumber: 'SX-9999-INVALID',
      },
    });
    assert.equal(invalidOrd.status, 400);
    assert.match(invalidOrd.data.error, /not found/i);

    // 4. Reject invalid attachment file type
    const badForm = new FormData();
    badForm.append('subject', 'Invalid attachment test');
    badForm.append('description', 'Testing disallowed file extension upload.');
    badForm.append(
      'attachment',
      new Blob(['binary-exe'], { type: 'application/x-msdownload' }),
      'malware.exe'
    );
    const badFileRes = await fetch(`${baseUrl}/api/tickets`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${aaravToken}` },
      body: badForm,
    });
    assert.equal(badFileRes.status, 400);

    // 5. Submit valid multipart ticket with PNG screenshot + valid Order ID
    const validForm = new FormData();
    validForm.append('subject', 'Headphone earcup cushion tear');
    validForm.append('orderNumber', 'SX-2026-1001');
    validForm.append('description', 'Right earcup cushion arrived slightly torn in box.');
    validForm.append('priority', 'high');
    validForm.append(
      'attachment',
      new Blob(['fake-png-bytes'], { type: 'image/png' }),
      'cushion-damage.png'
    );

    const createdRes = await fetch(`${baseUrl}/api/tickets`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${aaravToken}` },
      body: validForm,
    });
    const createdData = await createdRes.json();
    assert.equal(createdRes.status, 201);
    assert.ok(createdData.ticket.ticket_number.startsWith('TKT-'));
    assert.equal(createdData.ticket.status, 'open');
    assert.equal(createdData.ticket.order_number, 'SX-2026-1001');
    assert.equal(createdData.ticket.customer_name, 'Aarav Sharma');
    assert.ok(createdData.ticket.attachment_url?.startsWith('/api/uploads/'));

    // 6. Verify ticket persists in DB and attachment is retrievable
    const listRes = await api('/api/tickets', { token: aaravToken });
    assert.equal(listRes.status, 200);
    assert.ok(listRes.data.tickets.some((t) => t.id === createdData.ticket.id));

    const detailRes = await api(`/api/tickets/${createdData.ticket.id}`, { token: aaravToken });
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.data.ticket.subject, 'Headphone earcup cushion tear');

    const attachRes = await fetch(`${baseUrl}${createdData.ticket.attachment_url}`);
    assert.equal(attachRes.status, 200);
  });
});
