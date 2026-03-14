# AI Sales Agent — Demo Application

A secure, professional AI-powered sales assistant system that simulates **Messenger**, **WhatsApp**, and **Instagram** chat experiences. The AI agent negotiates product prices with customers within backend-enforced pricing rules, captures leads, and escalates when needed.

## 🚀 Quick Start

### Prerequisites
- **Node.js** ≥ 18
- **pnpm** ≥ 8 (`npm install -g pnpm`)

### Setup

```bash
# 1. Navigate into the project
cd ai-sales-agent

# 2. Install all dependencies
pnpm install

# 3. Copy environment files
cp apps/api-server/.env.example apps/api-server/.env

# 4. Generate Prisma client & push schema to SQLite
cd apps/api-server
npx prisma generate
npx prisma db push

# 5. Seed demo data
pnpm seed

# 6. Start both servers (from root)
cd ../..
pnpm dev:api   # Terminal 1 — API on :4000
pnpm dev:web   # Terminal 2 — Web on :3000
```

### Demo Login
- **Email:** `admin@salesagent.demo`
- **Password:** `Demo@2024Secure!`

---

## 🏗️ Architecture

```
ai-sales-agent/
├── apps/
│   ├── admin-web/     # Next.js 14 (App Router) + Tailwind CSS
│   └── api-server/    # Express.js + TypeScript + Prisma + SQLite
├── packages/
│   └── shared-types/  # Shared TypeScript enums, interfaces, DTOs
└── docs/              # Documentation
```

### Tech Stack
| Layer      | Technology                          |
|-----------|--------------------------------------|
| Frontend  | Next.js 14, TypeScript, Tailwind CSS |
| Backend   | Express.js, TypeScript               |
| Database  | SQLite (via Prisma ORM)              |
| Auth      | bcrypt + JWT in httpOnly cookies     |
| AI        | Mock provider (OpenAI swappable)     |
| Security  | Helmet, CORS, rate limiting, Zod     |

---

## 📋 Features

### Admin Dashboard
- Summary stats (chats, deals, escalations, leads)
- Recent conversations, leads, and escalations tables
- Real-time notification center

### Product Management
- Full CRUD with floor price / listed price validation
- Soft deactivation (no hard deletes)
- Category support

### 3-Channel Conversation Simulator
- **Messenger** (blue theme), **WhatsApp** (green), **Instagram** (pink/purple)
- Real-time AI negotiation with backend-enforced pricing rules
- Product selection, conversation state machine, negotiation status display
- Returning customer support (resumes previous context)

### AI Negotiation Engine
Conversation states: `NEW_INQUIRY` → `PRODUCT_DISCUSSION` → `NEGOTIATION_IN_PROGRESS` → `AWAITING_CUSTOMER_DETAILS` → `DEAL_AGREED` / `ESCALATED` / `CLOSED`

Rules (backend-enforced, never overridden by AI):
- Offer ≥ listed price → Accept
- Offer ≥ 90% of listed → Accept
- Offer ≥ floor price → Counter-offer (midpoint)
- Offer < floor price → Reject + Escalate

### Lead Management
- List with status filters and detail panel
- Status workflow: `NEW` → `QUALIFIED` → `DEAL_AGREED` → `OWNER_PENDING` → `CLOSED` / `REJECTED`

### Escalation Queue
- Price comparison (offered vs floor vs listed)
- Review & resolve actions

### Audit Trail
- Complete activity logging: login/logout, product CRUD, conversations, offers, escalations, lead changes

---

## 🔐 Security

- **httpOnly cookies** — no tokens in localStorage
- **bcrypt** (12 rounds) for password hashing
- **Helmet** (CSP, HSTS, X-Frame-Options, XSS filter)
- **Strict CORS** (locked to specific origins)
- **Rate limiting** (global + auth-specific brute-force protection)
- **Deep input sanitization** (HTML/script stripping on all requests)
- **Zod validation** on all API inputs
- **Backend-enforced pricing** — AI cannot override business rules
- **No stack traces** exposed to clients
- **Audit logging** on all critical actions

See [SECURITY.md](./SECURITY.md) for full security documentation.

---

## 🧪 Demo Data

The seed script creates:
- 1 admin user
- 8 products (Electronics, Gaming, Furniture)
- 4 customers across all channels
- 4 conversations: successful deal, escalation, in-progress inquiry, returning customer
- Sample leads, escalations, notifications, and audit logs

---

## ⚙️ Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment | `development` |
| `PORT` | API server port | `4000` |
| `JWT_SECRET` | JWT signing secret (≥32 chars) | — |
| `COOKIE_SECRET` | Cookie signing secret | — |
| `CORS_ORIGIN` | Allowed frontend origin | `http://localhost:3000` |
| `DATABASE_URL` | Prisma database URL | `file:./dev.db` |
| `AI_PROVIDER` | AI provider (`mock` / `openai`) | `mock` |
| `OPENAI_API_KEY` | OpenAI key (when provider=openai) | — |

---

## 📁 API Routes

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/login` | Admin login |
| POST | `/api/auth/logout` | Admin logout |
| GET | `/api/auth/me` | Current session |
| GET/POST | `/api/products` | List / Create products |
| GET/PATCH/DELETE | `/api/products/:id` | Get / Update / Deactivate |
| GET/POST | `/api/conversations` | List / Create conversations |
| POST | `/api/conversations/:id/messages` | Send message + get AI reply |
| GET/PATCH | `/api/leads` | List leads, update status |
| GET/PATCH | `/api/escalations` | List escalations, update status |
| GET | `/api/dashboard/summary` | Dashboard stats |
| GET | `/api/notifications` | List notifications |
| GET | `/api/audit-logs` | Audit trail |
