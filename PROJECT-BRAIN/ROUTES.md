# OneFidel — Routes

## Frontend Routes (React Router)

**TODO / NOT DEFINED YET**

No routes have been implemented. Routes will be added as pages are developed.

### Planned Route Groups

| Group | Prefix | Description |
|-------|--------|-------------|
| Customer | `/` or `/customer/*` | Customer-facing pages |
| Merchant | `/merchant/*` | Merchant dashboard pages |
| Admin | `/admin/*` | Admin dashboard pages |
| Auth | `/auth/*` or `/login` | Authentication pages |

Exact route structure will be defined when pages are implemented.

## Backend Routes (Laravel API)

**TODO / NOT DEFINED YET**

No API routes have been implemented. Routes will be added as features are developed.

### Planned API Route Groups

| Group | Prefix | Description |
|-------|--------|-------------|
| Auth | `/api/auth/*` | Authentication endpoints |
| Customer | `/api/customer/*` | Customer operations |
| Merchant | `/api/merchant/*` | Merchant operations |
| Admin | `/api/admin/*` | Admin operations |
| Stamps | `/api/stamps/*` | Stamp transaction operations |

Exact API routes will be defined when features are implemented.

## Route Registry

This section will be updated as routes are created.

### Implemented Frontend Routes

| Path | Component | Status | Description |
|------|-----------|--------|-------------|
| `/` | `C01Welcome` | ✅ Implemented | Customer C01 — Welcome / Entry Page |
| `/join/:token` | `C15JoinMerchant` | ✅ Implemented | Customer C15 — Join Merchant (QR/NFC entry) |
| `/join/:token/confirm` | `RoutePlaceholder` | ⚠️ Placeholder | C16 — Join Confirmation (future) |
| `/cards/:merchantId` | `RoutePlaceholder` | ⚠️ Placeholder | C08 — Loyalty Card Details (future) |
| `/register` | `C02PhoneEntry` | ✅ Implemented | Customer C02 — Phone Number Entry (Registration) |
| `/login` | `C02PhoneEntry` | ✅ Implemented | Customer C02 — Phone Number Entry (Login) |
| `/auth/phone` | `C02PhoneEntry` | ✅ Implemented | Customer C02 — Direct Phone Auth Route |

### Implemented API Routes

| `GET /api/customer/join/{token}` | Merchant join data by QR/NFC token | ⚠️ Mock only (frontend fallback) |
