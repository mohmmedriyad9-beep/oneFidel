# OneFidel — Changelog

All notable changes to the OneFidel project are documented here.

---

## [0.6.0] — 2026-09-08

### Added
- **Backend Authentication Architecture & Phone Normalization (Laravel)**
  - `PhoneService`: Standardized Moroccan phone normalization (`06/07`, `6/7`, `+212`) and mobile prefix enforcement
  - `OtpService`: 4-tier anti-flooding rate limiter (60s cooldown, 3/hr & 5/day per phone, 5/min per IP, max 5 code attempts)
  - `CustomerAuthController`: Endpoints `POST /api/customer/auth/send-otp`, `POST /api/customer/auth/verify-otp`, `GET /api/customer/me`
  - Migration & `User` Model: Added `phone`, `phone_verified_at`, `role`, and Sanctum Bearer token support
- **Legal Terms & Privacy Bottom Sheet / Modal (`LegalModal.jsx`, `legalModal.css`)**
  - Smooth mobile bottom-sheet modal opening directly from C02 footer without losing user input
  - Segmented tab switcher between "Conditions d'utilisation" and "Politique de confidentialité"
  - Compliant legal terms covering OneFidel QR/NFC loyalty stands, rewards, anti-fraud, and CNDP Moroccan Law 09-08
  - Standalone routes `/terms` and `/privacy` via `LegalPage.jsx` for direct URL navigation
- **Typography Polish**: Loaded full weights (`wght@400;500;600;700;800;900`) for Plus Jakarta Sans font, rendering C01 and C02 titles in extra bold.

## [0.5.0] — 2026-09-08

### Added
- **Core Architecture Rule — SMS OTP Fraud & Flooding Protection (4-Tier Architecture)**
  - Frontend Cooldown Timer: 60-second visual countdown on resend action
  - Backend Rate Limiting: Max 3 requests/hour & 5 requests/day per phone; max 5 requests/min per IP; max 5 code attempts
  - Bot Protection: Cloudflare Turnstile / Invisible reCAPTCHA on OTP endpoints
  - Cost Optimization: Persistent sessions so recurring visits don't trigger OTP; dashboard spending caps
  - Updated `PROJECT-BRAIN/SECURITY.md` and `PROJECT-BRAIN/AUTHENTICATION.md`
- **C02 Logo Proportions Matching**: Matched `.c02-brand-logo` exact dimensions to `C01` (`300px` mobile, `320px` desktop).

## [0.4.0] — 2026-09-08

### Added
- **Core Architecture Rule — Stand Provisioning & QR/NFC Architecture** (`PROJECT-BRAIN/STAND-PROVISIONING.md`)
  - Stock provisioning workflow: Admin bulk creates stands (`ST-001`, `ST-002`, ...) with `status = AVAILABLE` and `merchantId = null`
  - Single visible QR code and NFC tag per physical stand pointing to the same random secure token (e.g. `/s/{token}`)
  - Merchant assignment by Admin via scanning the stand's existing QR code without manual ID typing or generating new codes
  - No Activation Code requirement for MVP flow
  - Strict security boundary: QR is public identity, stand assignment is authenticated Admin-only
  - Updated `ARCHITECTURE.md`, `DATABASE.md`, `ADMIN-FLOW.md`, `SECURITY.md`, `TODO.md`, and root `README.md`

## [0.3.0] — 2026-09-08

### Added
- **Customer C02 — Phone Number Entry / Welcome Login** (`frontend/src/pages/customer/C02PhoneEntry.jsx`, `c02PhoneEntry.css`)
  - Top navigation bar with back chevron navigation (`<`)
  - Centered official full brand logo
  - Hero header: "Bienvenue sur OneFidel 👋"
  - Subtitle: "Entrez votre numéro de téléphone pour continuer."
  - Moroccan phone number input with authentic Moroccan flag SVG badge, `+212` dial prefix, and auto-spacing formatter (`6 12 34 56 78`)
  - Primary button "Continuer" in signature OneFidel purple (`#5B3DF5`)
  - Footer with legal links to Conditions d'utilisation and Politique de confidentialité
  - Configured routes in `App.jsx`: `/register`, `/login`, and `/auth/phone`

## [0.2.0] — 2026-09-08

### Added
- **Customer C15 — Join Merchant Interface** (`frontend/src/pages/customer/C15JoinMerchant.jsx`, `c15JoinMerchant.css`)

## [0.1.0] — 2026-09-07

### Added
- **Customer C01 — Welcome / Entry Page** (`frontend/src/pages/customer/C01Welcome.jsx`, `c01Welcome.css`)
  - Prominent OneFidel brand logo header
  - Clean hero section with French copy: "Votre fidélité, récompensée."
  - Original abstract CSS/HTML digital loyalty stamp card visual component
  - Primary CTA ("Créer mon compte") routing to `/register`
  - Secondary CTA ("Se connecter") routing to `/login`
  - Mobile-first responsive styling and light mode design tokens
  - Route configuration in `App.jsx` with safe fallback placeholders

---

## [0.0.1] — 2026-09-06

### Added

- **Project initialization**
  - React.js frontend scaffolding (Vite + React)
  - Laravel backend scaffolding
  - MySQL connection configuration
  - Frontend folder structure (assets, components, pages, services, styles)
  - Axios API service base instance
  - Frontend dependencies: `axios`, `react-router-dom`

- **Documentation**
  - `PROJECT-BRAIN/` with 21 documentation files
  - `DESIGN-REFERENCE/` with brand assets and design reference document
  - Root `README.md`

- **Brand Assets**
  - `onefidel-logo-full.png` — Full logo (icon + text)
  - `onefidel-icon.png` — Standalone icon

- **Configuration**
  - `.gitignore` (root, frontend, backend)
  - `.env.example` files (frontend, backend)
  - CORS configuration for frontend-backend communication

### Not Implemented (Intentional)

- No pages, features, or UI
- No database migrations or models
- No controllers or business logic
- No authentication
