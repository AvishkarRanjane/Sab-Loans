# SAB Loanss — Complete Backend Manual Guide (`backend/`)

Welcome to the **SAB Loanss** Node.js backend (`Node.js v24 + Express + SQLite via node:sqlite`). This manual covers every file, database table, middleware layer, security boundary, REST endpoint, seed script, and automated test suite.

---

## 1. Directory & File Structure

```text
backend/
├── server.js                         # Production/dev HTTP entry point (boots Express on PORT)
├── package.json                      # Dependencies & scripts (start, dev, seed, test)
├── .env.example                      # Reference environment variables
├── MANUAL_GUIDE.md                   # This complete backend guide
├── data/
│   └── sabloanss.db                  # Auto-created & seeded SQLite database file
├── uploads/
│   ├── resumes/                      # Validated PDF/DOC/DOCX career resumes (max 4 MB)
│   └── media/                        # Validated PNG/JPG/WEBP banner & blog images
├── src/
│   ├── app.js                        # Express app factory (Helmet, CORS, rate limiting, API routes, SPA static host)
│   ├── config/
│   │   └── env.js                    # Environment config (PORT, JWT_SECRET, CORS_ORIGINS, DB_PATH, Turso/Blob tokens)
│   ├── db/
│   │   ├── database.js               # Async DB adapter: local node:sqlite + remote Turso libSQL HTTP (`@libsql/client/http`)
│   │   ├── seedData.js               # Seed catalog: 13 loan categories, 49 bank offers, 8 hero banners, 6 blogs, 4 jobs
│   │   └── seed.js                   # Async database seeder + demo users, referrals, chats & notifications
│   ├── middleware/
│   │   ├── auth.js                   # JWT signToken, authenticate (live DB check), optionalAuth & requireRoles RBAC
│   │   ├── upload.js                 # Multer v2 memory storage + Vercel Blob / local disk file persistence (max 4 MB)
│   │   └── errorHandler.js           # /api 404 handler & sanitized centralized error handler
│   ├── utils/
│   │   ├── asyncHandler.js           # Async route error wrapper for Express 4
│   │   ├── emi.js                    # Precision reducing-balance EMI engine + RFC 4180 CSV exporter (formula-safe)
│   │   ├── applicationHelpers.js     # Shared lender rate resolver, category range validation, ID generator & notifier
│   │   └── validators.js             # Email, 10-digit phone normalizer, PAN regex, positive-int parser & sanitizer
│   └── routes/
│       ├── public.js                 # Home data, 13 loan comparison tables, EMI API, Blogs, Newsletter, Careers & upload
│       ├── auth.js                   # Customer register/login, 6-digit OTP, Google Sign-In, Agent & Admin auth
│       ├── applications.js           # Loan wizard submission & public tracking lookup
│       ├── customer.js               # Customer dashboard, profile update & notifications
│       ├── agent.js                  # Agent referrals pipeline, referral submission & Ops support chat
│       ├── agentAdmin.js             # Agent Admin KYC approval/rejection & multi-agent support chat
│       └── contentAdmin.js           # Content Admin analytics, approvals, bank visibility toggles, Banner & Blog CRUD
└── tests/
    ├── emi.test.js                   # Unit tests for EMI math, 0% edge cases, validation & CSV generation
    └── api.test.js                   # Full end-to-end HTTP integration tests against in-memory SQLite
```

---

## 2. Environment Setup & Running Commands

### Prerequisites
- **Node.js v24+** (uses built-in `node:sqlite` — zero native C++ `node-gyp` build dependencies required!)

### Commands
```bash
cd backend
npm install                 # Install Express, Helmet, CORS, bcryptjs, JWT, Multer v2, Rate Limit
npm run seed                # Seed SQLite DB if empty (use `node src/db/seed.js --reset` to wipe & re-seed)
npm test                    # Run unit + full HTTP integration test suite (`node --test`)
npm start                   # Start production server on http://localhost:5000
npm run dev                 # Start watch-mode dev server (`node --watch server.js`)
```

### Environment Variables (`.env`)
Copy `.env.example` to `.env` if customizing settings:
- `PORT` (default `5000`)
- `NODE_ENV` (`development` | `production` | `test`)
- `JWT_SECRET` (required in production; automatic dev fallback only when `NODE_ENV !== 'production'`)
- `CORS_ORIGINS` (comma-separated origin allowlist)
- `DB_PATH` (default `./data/sabloanss.db`, or `/tmp/sabloanss.db` on Vercel without Turso)
- `TURSO_DATABASE_URL` & `TURSO_AUTH_TOKEN` (optional remote libSQL/Turso connection for serverless persistence on Vercel)
- `BLOB_READ_WRITE_TOKEN` (optional Vercel Blob token for cloud resume and banner media uploads)
- `GOOGLE_CLIENT_ID` (optional Google OAuth client ID; when unset in dev/test, `/api/auth/google` supports local demo fallback)
- `ALLOW_DEMO_OTP_PREVIEW` (`true` in dev so `/api/auth/otp/request` returns `devOtpPreview`; set `false` in production when integrating an SMS/Email provider)

---

## 3. Seeded Demo Accounts

| Role | Email | Password | Status | Portal Route |
| :--- | :--- | :--- | :--- | :--- |
| **Customer** | `customer@sabloanss.in` | `Customer@123` | `active` | `/login` -> `/dashboard` |
| **Agent (Approved)** | `agent@sabloanss.in` | `Agent@123` | `approved` | `/agent-login` -> `/agent-dashboard` |
| **Agent 2 (Approved)** | `neha.partner@sabloanss.in` | `Agent@123` | `approved` | `/agent-login` -> `/agent-dashboard` |
| **Agent (Pending)** | `pending.agent@sabloanss.in` | `Agent@123` | `pending` | Blocked until Agent Admin approves |
| **Agent Admin** | `agentadmin@sabloanss.in` | `Admin@123` | `active` | `/admin-login` -> `/agent-admin` |
| **Content Admin** | `contentadmin@sabloanss.in` | `Admin@123` | `active` | `/admin-login` -> `/content-admin` |

---

## 4. SQLite Database Schema (`src/db/database.js`)

All tables enable `PRAGMA foreign_keys = ON` and `PRAGMA journal_mode = WAL`:

1. **`users`**: Stores all roles (`customer`, `agent`, `agent_admin`, `content_admin`), salted bcrypt `password_hash`, `status`, `credit_score`, PAN, income, OTP hash & expiry.
2. **`agent_profiles`**: 1-to-1 extension for `agent` users (`agent_code`, `agency_name`, `commission_rate`, `total_earnings`, KYC notes, verifier metadata).
3. **`loan_categories`**: 13 seeded credit products (`slug`, rate bounds, amount bounds, max tenure, theme key, salaried/self-employed eligibility JSON, documents JSON).
4. **`bank_offers`**: Partner lenders linked to `loan_categories(slug)` with `is_visible` boolean toggled live by Content Admin.
5. **`loan_applications`**: Tracks direct customer & agent-referred loan submissions (`application_number`, `user_id`, `agent_id`, `estimated_emi`, `form_details_json`, `status`, `commission_amount`).
6. **`banners`**: Dynamic Hero Carousel slides displayed on the Home Page.
7. **`blog_posts`**: Financial insights CMS articles with category, featured flag, publish flag, and read counter.
8. **`newsletter_subscribers`**: Email list from the Blog sidebar.
9. **`jobs`**: Open careers positions.
10. **`job_applications`**: Candidate submissions + `/uploads/resumes/*` attachment metadata.
11. **`chat_messages`**: Persistent two-way conversation log between approved `agent` users and `agent_admin`.
12. **`notifications`**: User/agent alerts generated automatically on registration, loan submission, and status updates.
13. **`otp_challenges`**: Pre-verification OTP challenge store with attempt lockout so unverified requests never pollute `users`.

---

## 5. Complete REST API Catalog

### Health & Public APIs (`/api/health`, `/api/public/*`)
- `GET /api/health` — Returns service health & entity counts.
- `GET /api/public/home-data` — Returns active Hero Banners, all 13 Loan Categories (with live visible bank counts), recent Blogs, and aggregate stats.
- `GET /api/public/loans` — Lists all active loan categories.
- `GET /api/public/loans/:slug?search=&sort=&page=&limit=` — Returns single loan category + paginated, sorted **visible** bank offers.
- `POST /api/public/emi/calculate` — Computes monthly EMI, total interest, total payable, yearly summary, and full month-by-month amortization schedule.
- `POST /api/public/emi/export-csv` — Returns downloadable RFC 4180 CSV schedule with spreadsheet formula-injection protection.
- `GET /api/public/blogs?category=&search=&page=&limit=` — Lists published blogs, featured article, categories & pagination.
- `GET /api/public/blogs/:slug` — Returns full blog detail, increments `views_count`, and returns recent articles.
- `POST /api/public/newsletter` — Subscribes an email address idempotently.
- `GET /api/public/careers?search=` — Returns leadership team, awards, and searchable open roles.
- `POST /api/public/careers/apply` — Accepts `multipart/form-data` with optional `resume` (`PDF/DOC/DOCX`, max 4 MB).

### Authentication APIs (`/api/auth/*`)
- `POST /api/auth/register` — Registers Customer & returns JWT.
- `POST /api/auth/login` — Authenticates Customer via email + password.
- `POST /api/auth/otp/request` — Generates 6-digit SHA-256 hashed OTP (10-min TTL) for Customer email or phone.
- `POST /api/auth/otp/verify` — Verifies 6-digit OTP using `crypto.timingSafeEqual` and issues JWT.
- `POST /api/auth/google` — Verifies Google ID token (if `GOOGLE_CLIENT_ID` configured) or runs dev sandbox Google Sign-In.
- `POST /api/auth/agent/register` — Submits Channel Partner KYC (`status: 'pending'`).
- `POST /api/auth/agent/login` — Authenticates approved Agents (returns `403 AGENT_PENDING` / `AGENT_REJECTED` otherwise).
- `POST /api/auth/admin/login` — Authenticates `agent_admin` or `content_admin` with strict role verification.
- `GET /api/auth/me` — Returns current authenticated user & agent profile.

### Loan Applications (`/api/applications/*`)
- `POST /api/applications` — Submits any of the 13 loan wizards (`optionalAuth` attaches `user_id` or `agent_id` + commission if signed in). Computes indicative EMI server-side and generates `SAB-2026-...` tracking ID.
- `GET /api/applications/track/:applicationNumber` — Public application tracking status lookup.

### Customer Portal (`/api/customer/*` — Requires `customer` JWT)
- `GET /api/customer/dashboard` — Profile, credit score, applications, notifications & unread count.
- `PUT /api/customer/profile` — Updates name, phone, PAN, city, employment type & monthly income.
- `GET /api/customer/applications` — Lists customer's applications.
- `PATCH /api/customer/notifications/read-all` & `PATCH /api/customer/notifications/:id/read` — Marks notifications read.

### Agent Portal (`/api/agent/*` — Requires approved `agent` JWT)
- `GET /api/agent/dashboard?status=&search=` — Agent KPIs, commission totals, notifications & filterable referral pipeline.
- `PATCH /api/agent/notifications/read-all` & `PATCH /api/agent/notifications/:id/read` — Marks partner alerts read.
- `POST /api/agent/referrals` — Submits a new referred client loan application.
- `GET /api/agent/chat` & `POST /api/agent/chat` — Two-way support chat with Agent Admin.

### Agent Admin Portal (`/api/admin/agent-admin/*` — Requires `agent_admin` JWT)
- `GET /api/admin/agent-admin/overview?status=&search=` — Partner counts & directory.
- `PATCH /api/admin/agent-admin/agents/:id/status` — Approves/rejects/suspends agents & adjusts commission rate.
- `GET /api/admin/agent-admin/chats` — Lists active partner chat threads & unread counts.
- `GET /api/admin/agent-admin/chats/:agentUserId` & `POST /api/admin/agent-admin/chats/:agentUserId` — Read & reply to agent messages.

### Content Admin Portal (`/api/admin/content/*` — Requires `content_admin` JWT)
- `GET /api/admin/content/overview` — Analytics (category & status breakdowns), applications, banners, blogs, loan-bank summaries, job applicants, and newsletter subscribers.
- `PATCH /api/admin/content/applications/:id/status` — Updates application status (`pending`, `under_review`, `approved`, `disbursed`, `rejected`), notifies both customer & agent, and recalculates agent `total_earnings` on disbursal.
- `POST /api/admin/content/banners`, `PUT /api/admin/content/banners/:id`, `PATCH /api/admin/content/banners/:id/toggle`, `DELETE /api/admin/content/banners/:id` — Full Banner CRUD.
- `POST /api/admin/content/blogs`, `PUT /api/admin/content/blogs/:id`, `DELETE /api/admin/content/blogs/:id` — Full Blog CRUD.
- `GET /api/admin/content/loans/:slug/banks`, `PATCH /api/admin/content/banks/:id/toggle`, `POST /api/admin/content/banks`, `DELETE /api/admin/content/banks/:id` — Live Bank Visibility & Offer management.
- `POST /api/admin/content/upload-media` — Image upload (`PNG/JPG/WEBP`).
- `PATCH /api/admin/content/careers/applications/:id` — Updates job candidate status.

---

## 6. Security Controls Built Into Backend
- **Helmet Security Headers & CSP**: Enforces Content-Security-Policy, `X-Content-Type-Options: nosniff`, and strict frame protections.
- **CORS Allowlist**: Explicit origin checking via `env.CORS_ORIGINS`.
- **Rate Limiting**: Express rate limiter protects `/api/auth/*` against brute-force attacks.
- **Live DB Session Validation**: `authenticate` middleware verifies JWT signature *and* checks user `status` in SQLite on every request so suspended/rejected users lose access immediately.
- **Strict Parameterized SQL**: Zero string interpolation of user-supplied values in SQLite queries.
- **Safe File Uploads**: Multer v2 rejects unsupported MIME types, deletes files immediately if downstream validation fails, and generates cryptographic filenames outside executable paths.
- **Static Hosting**: Automatically serves `../frontend/dist` in production with SPA fallback so both API and UI run seamlessly under a single Node.js process.

---

## 7. How Backend Connects to Frontend (`frontend/`)
- **Single-Origin Serving**: Once `npm run build` is executed inside `../frontend/`, `src/app.js` serves `../frontend/dist/` at `/` and falls back all non-`/api` and non-`/uploads` routes to `index.html` for React Router v7 navigation.
- **CORS & Dev Proxy**: During Vite dev mode (`http://localhost:5173`), CORS permits `localhost:5173` and Vite proxies `/api/*` and `/uploads/*` straight to `http://127.0.0.1:5000`.
- **Full Frontend Documentation**: See `../frontend/MANUAL_GUIDE.md` for the component map, design system, 12-language RTL engine, calculators, and page routing guide.
