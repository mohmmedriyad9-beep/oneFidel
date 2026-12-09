# OneFidel — B2B2C Digital Loyalty SaaS (PFE Project)

> **Living Project Tracker & AI Collaboration Guide**  
> This `README.md` tracks everything **already built & verified** vs. **what remains to be done**, and defines the **mandatory collaboration rules** for any AI assistant working on this repository.

---

## 1. AI Collaboration Protocol (MANDATORY FOR ANY AI)

If you are an AI assistant joining this project, **you must work *with* the developer (a Développement Digital PFE student), not instead of them**:

1. **Plan First, Code Later (`GO` Gate)**: Never create, edit, or delete any file before explaining:
   - What the task is and **why** we need it (*Why before How*).
   - The architecture & data flow.
   - Which exact files will be affected.
   - Waiting for the user's explicit **`GO`** approval.
2. **One Step at a Time**: Never implement multiple phases or large features in one dump. Finish one task, verify/test it together, and get validation before moving on.
3. **Explain in Moroccan Darija**: Explain concepts, choices, and code in **Moroccan Darija** while keeping technical terms in English/French. Use academic French only when drafting PFE Rapport / Soutenance content if requested.
4. **Teach, Don't Just Code**: Explain the role of every file, class, method, API call, and database flow so the developer can defend every technical decision before the PFE jury.
5. **Never Invent Results**: Never claim a feature, API, or test works without actually running and verifying it. If using a Demo/Mock adapter (e.g., Google Wallet or OTP), state it clearly.
6. **Preserve Existing Code**: Always audit the workspace before changing anything. Do not delete working code or add unapproved dependencies.
7. **Keep This `README.md` Updated**: After every completed and verified step, update the checkboxes and **Current Focus** section in this file.

---

## 2. Project Identity & Fixed Technical Decisions

- **Product**: `OneFidel` (`onefidel.com`) — B2B2C SaaS replacing paper loyalty cards for local Moroccan merchants with **Google Wallet** digital passes (Apple Wallet ready for future via Strategy Pattern).
- **Business Model**: Done-For-You onboarding (300 DH launch offer, setup < 30 min, physical QR Stand delivered).
- **QR Code Only (NO NFC)**:
  - **Merchant Stand QR** (`/s/:standCode`): Identifies merchant, routes new customers to registration or returning customers to Customer Portal.
  - **Customer Loyalty Pass QR**: Inside Google Wallet; scanned by Merchant/Caissier to credit Points/Tampons or redeem rewards.
- **Tech Stack (Locked)**:
  - **Frontend**: React 19, JavaScript (ES6+ / JSX), Vite, React Router, Axios, Tailwind CSS v4.
  - **Backend**: Laravel 12, PHP 8.2, Laravel Sanctum, REST API (`/api/v1/`), Eloquent ORM.
  - **Database**: MySQL 8.0 (`onefidel`).
- **UI / Design System (Strict)**:
  - **Light Mode Only** (no Dark Mode, no theme toggle).
  - **5 Brand Colors Only**: `#5B3DF5` (Primary Purple), `#19C37D` (Accent Green), `#171717` (Dark/Ink), `#FFFFFF` (White), `#F7F7FA` (Secondary Background).
  - **Typography**: `Plus Jakarta Sans` (400, 600, 700).
  - **Logos**: `frontend/public/images/onefidel-logo-full.jpg` & `onefidel-icon.jpg` (use as-is, no redraw/recolor/crop).

---

## 3. Environment & Quick Start

### Structure
- `frontend/`: React + Vite + JavaScript (JSX) + Tailwind CSS v4
- `backend/`: Laravel 12 API + MySQL

### 1. MySQL Database
Create the database and configure credentials in `backend/.env` (copy from `backend/.env.example`):
```sql
CREATE DATABASE onefidel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Backend (Laravel)
```powershell
cd backend
composer install
copy .env.example .env
& "C:\xampp\php\php.exe" artisan key:generate
& "C:\xampp\php\php.exe" artisan migrate
& "C:\xampp\php\php.exe" artisan serve
```
API runs at `http://127.0.0.1:8000` (`/api/health`).

### 3. Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```
App runs at `http://localhost:5173` (proxies `/api` to Laravel `http://127.0.0.1:8000`).

---

## 4. Live Project Progress (Roadmap)

### Phase 0 — Environment & Socle Setup
- [x] `backend/` initialized with Laravel 12, Sanctum `^4.5`, MySQL config in `.env.example`, CORS (`cors.php`), and `GET /api/health` (`routes/api.php`).
- [x] `frontend/` initialized with React 19, Vite, JavaScript (JSX), React Router, Axios (`src/lib/api.js`), Vite `/api` proxy, Tailwind v4 design tokens (`src/index.css`), `Plus Jakarta Sans` font, and original `.jpg` logos.
- [x] Initial environment test screen in `frontend/src/App.jsx`.
- [x] **Local Machine Setup Check**: `backend/vendor/`, `backend/.env` (MySQL `onefidel` on port `3308`), and `php artisan migrate` verified (`frontend/node_modules/` via `npm install` pending if not yet run).

### Phase 1 — Discovery & Requirements (`VALIDATED`)
- [x] 4 Actors defined: `SUPER_ADMIN`, `MERCHANT_OWNER`, `MERCHANT_STAFF` (Caissier — Least Privilege), `CUSTOMER` (Zero-login).
- [x] Stand Pool rules: physical stands separated from merchants (`available`, `assigned`, `inactive`), batch creation, safe assign/unassign history, dynamic `/s/:standCode` routing + Neutral Fallback.
- [x] Loyalty Engine: **POINTS** (`floor(amount_dh / points_dh_unit) * points_per_unit`, no decimals) & **TAMPONS** (5–10 slots, final slot triggers `Redeem Free Reward` confirmation before reset to 0).
- [x] Customer Experience: Registration (Full Name, Phone/Email, DOB) → `pass_token` + `pass_code` + `referral_code` → Google Wallet → Customer Portal (Google Review + Referral).
- [x] Returning Customer & Recovery: Hybrid Zero-Login (`pass_token` in storage + Google Wallet link) + **OTP Recovery C1** (`OtpServiceInterface` + `DemoOtpDriver`).
- [x] Referral System (A → B): `pending_first_purchase` on signup; atomic rewards granted only after B's first qualified purchase (anti-self-referral, idempotency, row locking).
- [x] Retention & Notifications: Geolocation config (respecting Google Wallet limits), 30-day inactivity job with cooldown, Promotional Broadcast logs.

### Phase 2 — System Architecture & API Design (`VALIDATED`)
- [x] Validate Sanctum **Bearer Tokens** strategy (`HasApiTokens` on `User`, 24h expiration in `config/sanctum.php`, revocation, RBAC abilities, trade-offs vs. cookies).
- [x] Set up `/api/v1/` route group skeleton & security boundaries (`Public/Customer`, `Merchant Scanner`, `Merchant Owner`, `Super Admin`) in `backend/routes/api.php`.
- [x] Set up Axios Bearer Token client (`baseURL: /api/v1`, Request/Response interceptors) in `frontend/src/lib/api.js`.
- [x] Define Backend Layered Architecture (`Http/Controllers/Api/V1`, `Http/Requests/V1`, `Http/Resources/V1`, `Http/Middleware`, `Services`, `Contracts`, `Adapters`, `Policies`) & Frontend feature-based structure (`features/`, `components/ui/`, `layouts/`, `routes/`, `services/`, `hooks/`, `utils/` — folders will be populated in Phases 5–6).

### Phase 3 — Database Engineering (`VALIDATED`)
- [x] Design MCD, MLD, ERD & UML Class Diagram (14 entities, including `discount_dh` on `rewards` & `reward_redemptions`).
- [x] Validate all 14 core tables with FKs, indexes, soft deletes, and immutability rules (`transactions`, `reward_redemptions`, `audit_logs`).
- [x] Write Laravel Migrations — **Batch 1 (Core & Stands)**: `merchants`, `users` (`role`, `merchant_id`, `is_active`, `softDeletes`), `stands`, `stand_assignments`.
- [x] Write Laravel Migrations — **Batch 2 (Loyalty & Customers)**: `loyalty_programs`, `customers`, `loyalty_passes`, `transactions`.
- [x] Write Laravel Migrations — **Batch 3 (Rewards, Referrals & Security)**: `rewards`, `reward_redemptions`, `referrals`, `otp_verifications`, `notification_logs`, `audit_logs`.
- [x] Run & verify `php artisan migrate` on local MySQL `onefidel` database.

### Phase 4 — UI/UX Design (`PENDING`)
- [ ] User flows, wireframes, and page-by-page review before implementation (Landing, Login, Stand Onboarding + Fallback, Customer Portal, Merchant Scanner, Merchant Dashboard, Super Admin Dashboard).

### Phase 5 — Backend Engineering (`IN PROGRESS`)
- [x] Eloquent Models & Relationships — **Batch 1A (8 Core Models)**: `User`, `Merchant`, `Stand`, `StandAssignment`, `LoyaltyProgram`, `Customer`, `LoyaltyPass`, `Transaction`.
- [x] Eloquent Models & Relationships — **Batch 1B (6 Support Models)**: `Reward`, `RewardRedemption`, `Referral`, `OtpVerification`, `NotificationLog`, `AuditLog`.
- [x] Database Seeders (`SuperAdminSeeder`).
- [x] RBAC Middleware (`EnsureUserHasRole` registered as `'role'` in `bootstrap/app.php`) + `LoginRequest` + `UserResource`.
- [x] Authentication (`AuthController`: `/api/v1/auth/login` with `throttle:10,1`, `logout`, `me`) — **Verified in Postman** (`200 OK`, Bearer token + `SUPER_ADMIN` user).
- [x] Audit Logging helper (`AuditService`).
- [ ] Policies.

### Phase 6 — Frontend Engineering (`VALIDATED`)
- [x] **Step 1 (Auth & UI Socle)**: Reusable UI components (`Button`, `Card`, `Input`, `Badge` — strict Light Mode 5 colors), `AuthContext`, `ProtectedRoute`, `LoginPage` (`/login`), and role-based routing (`/admin`, `/merchant`, `/scanner`) — **Verified in Browser** (`SUPER_ADMIN` & `MERCHANT_OWNER`).
- [x] **Step 2 (Customer Experience)**: `/s/:standCode` (Onboarding + Neutral Fallback + Hybrid Zero-Login + OTP C1) & `/portal/:passToken` (Customer Portal with Tampons/Points, Demo Google Wallet, Google Review, WhatsApp Referral).
- [x] **Step 3 (Merchant & Caissier)**: `/scanner` (QR Scanner + Points/Tampons + `Redeem Free Reward`) & `/merchant` (Dashboard: Analytics, Customers, Rewards, Staff, Notifications/Broadcast).
- [x] **Step 4 (Super Admin & Landing)**: `/admin` (Overview, Stand Pool batch/assign/unassign, Done-For-You Merchants) & `/` (Landing Page 300 DH + WhatsApp) — **`npm run build` passed (`✓ 1758 modules transformed`)**.

### Phase 7 — Core Business Features & Integrations (`IN PROGRESS`)
- [x] Super Admin Stand Pool: batch creation (`OF-1001`... — **Verified in Postman**), listing, atomic Assign/Unassign with `StandAssignment` history & `AuditLog`.
- [x] Super Admin Merchant CRUD (`MerchantManagementService` + `Admin\MerchantController`: Done-For-You onboarding + safe disable/delete releasing stands) — **Verified in Postman**.
- [x] Super Admin Global Overview (`GET /api/v1/admin/overview`).
- [x] Stand Dynamic Routing (`/api/v1/stands/{standCode}` + Neutral Fallback + returning `pass_token` check) & Customer Registration (`/api/v1/stands/{standCode}/register`) — **Verified in Postman**.
- [x] Wallet Integration (`WalletProviderInterface` + `DemoGoogleWalletAdapter` clearly marked as Demo/Mock until live Google Wallet credentials are added) — **Verified in Postman**.
- [x] Customer Portal (`GET /api/v1/passes/{passToken}`, `wallet-link` with Google Review + WhatsApp Referral) & OTP C1 (`OtpServiceInterface` + `DemoOtpDriver` + `OtpRecoveryService`) — **Verified in Postman**.
- [x] Merchant Scanner (`POST /api/v1/merchant/scan/lookup`, `credit`, `redeem`), Points (`floor` integer), Tampons (`Redeem Free Reward` confirmation & cycle reset), and Atomic Referral Engine (`A → B` first purchase) — **Verified in Postman** (`stamps_count: 1/8`).
- [x] Merchant Owner Management (Batch A): Staff/Caissier CRUD (`/merchant/staff`), Rewards CRUD (`/merchant/rewards`), Loyalty Program settings (`/merchant/loyalty-program`), Customers list (`/merchant/customers`).
- [x] Merchant Owner Analytics, Promo Broadcast, Geolocation settings & 30-day Inactivity Scheduled Job (`onefidel:send-inactivity-reminders` daily in `routes/console.php`).

### Phase 8 — Testing, Quality & Security (`VALIDATED`)
- [x] Write PHPUnit Unit & Feature tests: `LoyaltyProgramTest`, `RbacSecurityTest`, `ReferralAndTamponsFlowTest`, `OtpRecoveryTest`.
- [x] Run & verify `php artisan test` locally: **7 passed (36 assertions)** in `10.81s` (fixed `DemoOtpDriver` `local`/`testing` env check).

### Phase 9 — Git, CI/CD, DevOps & Deployment (`IN PROGRESS`)
- [x] **CI Pipeline**: GitHub Actions workflow added (`.github/workflows/ci.yml`: runs `php artisan test` + `npm run build` on every push/PR to `main`/`master`).
- [ ] **CD Pipeline**: Configure automated deployment workflow (`.github/workflows/cd.yml` via SSH/VPS or cloud provider once hosting & secrets are ready).
- [ ] **Git & Production Ops**: Run Conventional Commits locally, configure production `.env`, HTTPS, automated MySQL backups, and monitoring.

### Phase 10 — PFE Report & Soutenance (`PENDING`)
- [ ] Rapport de PFE (Cahier des charges, Analyse, UML, Architecture, Security, Testing) + Soutenance Slides + Live Demo Script + Jury Q&A.

### Phase 11 — SEO, AEO & GEO (`PLANNED`)
- [ ] After completing the current DevOps/deployment work and PFE deliverables, optimize the OneFidel app for Search Engine Optimization (SEO), Answer Engine Optimization (AEO), and Generative Engine Optimization (GEO).

---

## 5. Current Focus & Next Step

- **Last Verified State**: Phase 8 **VALIDATED** (`7 passed, 36 assertions` + `vite build` passed); GitHub Actions CI pipeline (`.github/workflows/ci.yml`) added and tracked in Phase 9.
- **Current Phase**: **Phase 9 — Git, CI/CD, DevOps & Deployment**.
- **Next Step**: Commit all changes locally with Conventional Commits, set up CD/Hosting when ready, and start **Phase 10 (Rapport de PFE & Soutenance)** when requested by the developer.
