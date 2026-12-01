# SupportX AI

**Support Smarter. Respond Faster. Serve Better.**

SupportX AI is a production-oriented, multi-agent AI Customer Support & Sales platform built for e-commerce operations. It orchestrates five specialized agents integrated with a real relational database (Supabase PostgreSQL in production, with built-in SQLite parity for zero-config local execution and automated testing).

---

## Multi-Agent Architecture

1. **Agent 1 — Customer Understanding Agent** (`server/src/agents/customerUnderstandingAgent.js`)
   - Classifies 10 customer intents (`order_tracking`, `product_enquiry`, `product_recommendation`, `payment_issue`, `return_request`, `refund_enquiry`, `cancellation_request`, `complaint`, `general_faq`, `human_support_request`), sentiment, priority, entities, and escalation recommendations in structured JSON.
2. **Agent 2 — Data Retrieval Agent** (`server/src/agents/dataRetrievalAgent.js`)
   - Retrieves verified customer orders (with JWT + ownership checks), products, FAQs, and company policies. Never invents order IDs, delivery dates, or prices.
3. **Agent 3 — Action Execution Agent** (`server/src/agents/actionExecutionAgent.js`)
   - Exposes 7 validated backend tools (`createSupportTicket`, `requestOrderCancellation`, `createReturnRequest`, `createRefundRequest`, `updateCustomerDetails`, `checkOrderStatus`, `searchProducts`).
   - Enforces policy rules: explicit confirmation for cancellations, `pending_approval` status for refund requests, verified ownership, and full audit logging.
4. **Agent 4 — Escalation Agent** (`server/src/agents/escalationAgent.js`)
   - Automatically escalates human requests, payment failures, fraud allegations, angry customers, low-confidence queries, and repeated unresolved issues—creating an `escalated` ticket with an AI conversation summary for the Admin Console.
5. **Agent 5 — Sales Assistant Agent** (`server/src/agents/salesAssistantAgent.js`)
   - Extracts budget and feature requirements, filters real inventory, compares products, and suggests in-stock alternatives.

---

## Quick Start (Local Development)

### 1. Install Dependencies
```bash
npm install
npm --prefix server install
npm --prefix client install
```

### 2. Configure Environment (Optional for Local Mode)
Copy `server/.env.example` to `server/.env`.
- Out of the box (`DB_MODE=sqlite`), SupportX AI uses Node's built-in `node:sqlite` relational database seeded with realistic products, orders, FAQs, policies, and demo users.
- To connect **Supabase PostgreSQL** and **Google Gemini API**:
  1. Run [supabase/schema.sql](supabase/schema.sql), [supabase/rls.sql](supabase/rls.sql), and [supabase/seed.sql](supabase/seed.sql) in your Supabase SQL Editor.
  2. Set `DB_MODE=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY` in `server/.env`.

### 3. Run Backend & Frontend
```bash
# Terminal 1 (Backend on http://localhost:5000)
npm run dev:server

# Terminal 2 (Frontend on http://localhost:5173)
npm run dev:client
```

### 4. Run Tests & Production Build
```bash
npm run test:server
npm run build:client
```

---

## Demo Accounts (Password: `SupportX@123`)

| Role | Email | Notes |
| --- | --- | --- |
| Customer | `aarav@customer.com` | Owns `SX-2026-1001` (shipped), `SX-2026-1002` (delivered), `SX-2026-1003` (confirmed) |
| Customer | `priya@customer.com` | Owns `SX-2026-1004` (payment failed) |
| Support Agent | `agent@supportx.ai` | Access to Escalated Ticket Queue & Approvals |
| Business Admin | `admin@supportx.ai` | Full Operations Console, Analytics, Approvals & Audit Logs |
