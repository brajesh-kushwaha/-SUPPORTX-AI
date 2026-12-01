# SUPPORTX AI
**Support Smarter. Shop Smarter. Respond Faster.**

An AI-powered e-commerce customer support, multi-website product price comparison, and shopping assistant platform powered by **Google ADK**, **Bright Data Product Scraper API**, **Python FastAPI**, **PostgreSQL (Supabase)**, and **React + TypeScript + Tailwind CSS**.

---

## Architecture Overview

| Layer | Directory | Tech Stack |
| --- | --- | --- |
| **Frontend** | `client/` | React, TypeScript, Vite, Tailwind CSS, Lucide React, Recharts, React Router |
| **FastAPI Backend (ADK + Bright Data)** | `backend/` | Python, FastAPI, Pydantic, SQLAlchemy, PostgreSQL/SQLite, Google ADK (`google-adk`), Bright Data Datasets v3 |
| **Node/Express Support API** | `server/` | Node.js, Express, Supabase PostgreSQL, Gemini, Brevo Email |
| **Database SQL** | `supabase/` | PostgreSQL Schema, RLS Policies, Seed Data |

---

## 8-Agent Google ADK System (`backend/app/agents/adk_orchestrator.py`)
1. **Root Orchestrator Agent** — Classifies requests and delegates to sub-agents.
2. **Product Search Agent** — Runs cache-first search and triggers Bright Data workflows.
3. **Price Comparison Agent** — Computes `Total Estimated Cost = Product Price + Shipping + Fees`, flags missing shipping with `"Final checkout price may vary."`, and highlights the `BEST DEAL` (*"Lowest price among the sources checked."*).
4. **Product Recommendation Agent** — Matches specs and budgets to real catalog items.
5. **Customer Support Agent** — Answers FAQs, return/refund rules, and logs tickets.
6. **Order Management Agent** — Enforces ownership checks and confirmation for order actions.
7. **Human Escalation Agent** — Escalates complex/payment/fraud cases with conversation context.
8. **Admin Analytics Agent** — Summarizes metrics, search activity, and savings for admins.

---

## Running Locally

### 1. Python FastAPI Backend (`backend/`, Port `8000`)
```powershell
python -m venv backend/.venv
.\backend\.venv\Scripts\pip.exe install -r backend/requirements.txt
copy backend\.env.example backend\.env
.\backend\.venv\Scripts\uvicorn.exe app.main:app --app-dir backend --reload --port 8000
```
- Interactive OpenAPI docs: `http://localhost:8000/docs`
- Run FastAPI pytest suite:
```powershell
.\backend\.venv\Scripts\pytest.exe backend/tests/test_supportx_api.py -v
```

### 2. React + TypeScript Frontend (`client/`, Port `5173`)
```powershell
npm --prefix client install
npm --prefix client run dev
```

### 3. Node/Express Support API (`server/`, Port `5000`)
```powershell
npm --prefix server install
npm --prefix server test
npm --prefix server start
```

---

## Hackathon Demo Instructions
1. Open `http://localhost:5173/login` for the **Welcome Back** login experience with role-based demo accounts (`SupportX@123`):
   - **Customer**: `aarav@customer.com` → Customer Dashboard (`/orders`)
   - **Support Agent**: `agent@supportx.ai` → Agent Dashboard (`/agent-dashboard`)
   - **Business Admin**: `admin@supportx.ai` → Admin Console (`/admin`)
2. Visit `/compare` (**Price Compare**) to search `iPhone 16 128GB`, `Samsung Galaxy S25`, `Dell Inspiron Laptop`, inspect `BEST DEAL` rankings, view Recharts price history, and test safe official seller checkout redirection.
3. Visit `/support` or click **Ask SupportX AI** to test multi-agent support, product recommendations, order tracking, and human escalation.
