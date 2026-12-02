# SAB Loanss — Smart Credit Comparison, Application & Partner Platform

<p align="center">
  <a href="https://sab-loans.vercel.app">
    <img src="https://img.shields.io/badge/Vercel-Live%20Demo-black?style=for-the-badge&logo=vercel" alt="Live Demo" />
  </a>
  <a href="https://github.com/AvishkarRanjane/Sab-Loans">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" alt="GitHub Repo" />
  </a>
  <img src="https://img.shields.io/badge/Node.js-24%2B-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js 24+" />
  <img src="https://img.shields.io/badge/Express-4.x-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6" />
  <img src="https://img.shields.io/badge/SQLite%20%2F%20Turso-libSQL-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite / Turso" />
</p>

> 🌐 **Live Production URL**: [https://sab-loans.vercel.app](https://sab-loans.vercel.app)
>
> **SAB Loanss** is a full-stack digital loan comparison, eligibility estimation, application tracking, and DSA Channel Partner operations platform built with a clean decoupled **React + Vite (`frontend/`)** client and **Node.js + Express (`backend/`)** API.

---

## Repository Structure

```text
Sab-Loans/
├── backend/              # Node.js + Express REST API, auth, SQLite/Turso adapter, Blob uploads & tests
│   ├── src/
│   │   ├── config/       # Environment loading & security validation
│   │   ├── db/           # Schema DDL, local SQLite & remote libSQL adapter, deterministic seed
│   │   ├── middleware/   # JWT RBAC auth, Multer memory/Blob upload handler, error handlers
│   │   ├── routes/       # Public, Auth, Applications, Customer, Agent, Agent Admin & Content Admin APIs
│   │   └── utils/        # EMI calculator, validators, application helpers, async handler
│   ├── tests/            # Unit & integration tests (node:test)
│   ├── .env.example      # Environment variable template (real secrets are gitignored)
│   └── MANUAL_GUIDE.md   # Full backend architecture & API reference
├── frontend/             # React 19 + Vite SPA across 13 loan categories & 4 role portals
│   ├── public/images/    # Optimized campaign visuals & SVG assets
│   ├── src/              # Pages, role dashboards, EMI/eligibility calculators, design system & tests
│   └── MANUAL_GUIDE.md   # Full frontend architecture & UX guide
├── vercel.json           # Multi-service Vercel deployment routing (/api -> backend, /* -> frontend)
└── .gitignore            # Excludes .env*, secrets, node_modules, local DBs, uploads, dist & .vercel
```

---

## Key Capabilities

- **13 Loan Categories & 35+ Lender Comparison**: Searchable, sortable comparison tables across Personal, Home, Business, Education, Auto, Gold, Loan Against Property, Credit Cards, Cash Advance, Payday, Title, Debt Consolidation, and Pawnshop loans.
- **Interactive EMI & Eligibility Calculators**: Real-time reducing-balance EMI breakdown, year/month schedule preview, and downloadable CSV amortization reports.
- **Multi-Step Loan Wizard & Tracking**: Client-validated application submission generating unique `SAB-2026-...` tracking IDs with public live status tracking.
- **Four Role-Based Portals**:
  - **Customer Dashboard**: Saved profile KYC fields, loan status timeline, and live notification inbox.
  - **Channel Partner (Agent) Portal**: Client referral logging, commission tracking, and direct Agent Ops chat.
  - **Agent Admin Console**: DSA partner onboarding approval/rejection, custom commission rates, and support inbox.
  - **Content & Operations Admin Console**: Loan status updates, banner carousel CRUD, blog publishing, lender offer visibility toggles, and career applicant tracking.
- **Serverless & Cloud Ready**: Works zero-config locally with Node's built-in `node:sqlite` + disk uploads, and seamlessly switches to **Turso (`@libsql/client/http`)** + **Vercel Blob (`@vercel/blob`)** when deployed on Vercel.

---

## Local Development Setup

### 1. Environment Variables & Credential Hygiene

Real `.env` files, JWT secrets, database files, and cloud tokens are strictly excluded by `.gitignore`.

Copy the template in `backend/` when running locally:

```bash
cp backend/.env.example backend/.env
```

Never commit real secrets (`JWT_SECRET`, `TURSO_AUTH_TOKEN`, `BLOB_READ_WRITE_TOKEN`) into version control.

### 2. Install & Run Backend (`http://localhost:5000`)

```bash
cd backend
npm install
npm test
npm run dev
```

### 3. Install & Run Frontend (`http://localhost:5173`)

```bash
cd frontend
npm install
npm test
npm run dev
```

Open `http://localhost:5173` during development (Vite proxies `/api` and `/uploads` to `http://127.0.0.1:5000`), or build `frontend/dist` (`npm run build`) to let `backend/server.js` serve the full production bundle from `http://localhost:5000`.

---

## Documentation

- [Backend Manual Guide](backend/MANUAL_GUIDE.md)
- [Frontend Manual Guide](frontend/MANUAL_GUIDE.md)
