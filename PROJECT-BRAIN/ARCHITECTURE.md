# OneFidel — Architecture

## System Architecture

```
React.js (Frontend)
      ↓
Laravel REST API (Backend)
      ↓
MySQL (Database)
```

## Architecture Principles

- **Separation of concerns**: Frontend, backend, and database are strictly separated
- **API-first**: React communicates with Laravel exclusively through REST APIs
- **Backend authority**: Laravel is the single authority for:
  - Authentication
  - Authorization
  - Business logic
  - Validation
  - Database operations
  - API responses
- **Frontend responsibility**: React handles only:
  - UI rendering
  - User interaction
  - API consumption
  - Client-side state management
  - Routing (client-side)
- **No direct database access from frontend**: All data flows through the Laravel API

## Project Structure

```
OneFidel/
├── frontend/             ← React.js (Vite)
├── backend/              ← Laravel
├── PROJECT-BRAIN/        ← Documentation (source of truth)
├── DESIGN-REFERENCE/     ← Brand assets & design guide
├── README.md             ← Project README
└── .gitignore            ← Root gitignore
```

## Frontend Architecture

- **Framework**: React.js
- **Build tool**: Vite
- **Routing**: React Router DOM
- **API client**: Axios
- **Styling**: Vanilla CSS (no Tailwind unless explicitly requested)
- **State management**: TODO / NOT DEFINED YET

### Frontend Folder Structure

```
frontend/src/
├── assets/               ← Static assets (images, fonts)
├── components/           ← Reusable UI components
├── pages/                ← Page-level components
├── services/             ← API service layer (axios)
├── styles/               ← CSS files
├── App.jsx               ← Root application component
└── main.jsx              ← Entry point
```

## Backend Architecture

- **Framework**: Laravel (latest stable)
- **API type**: REST API (JSON responses)
- **Authentication**: TODO / NOT DEFINED YET (documented concept: Phone + OTP)
- **Database ORM**: Eloquent
- **Validation**: Laravel Form Requests
- **Authorization**: TODO / NOT DEFINED YET

### Backend Key Directories

```
backend/
├── app/
│   ├── Http/
│   │   ├── Controllers/  ← API controllers
│   │   ├── Middleware/    ← Custom middleware
│   │   └── Requests/     ← Form request validation
│   ├── Models/           ← Eloquent models
│   └── Services/         ← Business logic services
├── database/
│   └── migrations/       ← Database migrations
├── routes/
│   ├── api.php           ← API routes
│   └── web.php           ← Web routes (minimal use)
└── .env.example          ← Environment template
```

## Database Architecture

- **DBMS**: MySQL
- **ORM**: Laravel Eloquent
- **Migrations**: Laravel migrations (version-controlled schema)
- **Seeding**: TODO / NOT DEFINED YET

## Communication Flow

```
[React Frontend]
      │
      │  HTTP requests (axios)
      │  Content-Type: application/json
      │  Authorization: Bearer token (future)
      │
      ↓
[Laravel REST API]
      │
      │  Eloquent ORM
      │
      ↓
[MySQL Database]
```

## CORS Configuration

The Laravel backend must allow cross-origin requests from the React frontend development server.

- Development: `http://localhost:5173` (Vite default)
- Production: TODO / NOT DEFINED YET

## Physical Stand & QR/NFC Architecture

> [!IMPORTANT]
> Detailed source of truth: [`STAND-PROVISIONING.md`](./STAND-PROVISIONING.md).

- **Stock Provisioning**: Physical stands are created in bulk by Admin (`ST-001`, `ST-002`, ...) with `status = AVAILABLE` and `merchantId = null`.
- **Single QR + NFC**: Each stand has exactly **one** visible customer QR code and one NFC tag pointing to the same random public token (e.g. `/s/{token}`).
- **Merchant Association**: Admin scans the existing QR code on the physical stand to detect it and assign it to a merchant without typing IDs or generating new codes.
- **Security**: The QR is public and not a secret; assigning stands is strictly authenticated for Admin only.
- **No Activation Code**: No activation code is required for the MVP merchant assignment flow.

## Future Expansion Readiness

The architecture should allow future additions without major refactoring:

- Customer Mobile App (consuming the same API)
- Apple Wallet / Google Wallet integration
- POS/TPE integration
- Advanced employee permissions
- Advanced analytics

None of these are implemented in the MVP.
