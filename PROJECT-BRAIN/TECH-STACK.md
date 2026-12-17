# OneFidel — Technology Stack

## Core Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React.js | User interface |
| **Build Tool** | Vite | Frontend bundling & dev server |
| **Backend** | Laravel | REST API, business logic, auth |
| **Database** | MySQL | Primary data store |

## Frontend Dependencies

| Package | Purpose | Status |
|---------|---------|--------|
| `react` | UI library | ✅ Installed |
| `react-dom` | React DOM renderer | ✅ Installed |
| `react-router-dom` | Client-side routing | ✅ Installed |
| `axios` | HTTP client for API calls | ✅ Installed |

### Dev Dependencies

| Package | Purpose | Status |
|---------|---------|--------|
| `vite` | Build tool & dev server | ✅ Installed |
| `@vitejs/plugin-react` | React support for Vite | ✅ Installed |

## Backend Dependencies

| Package | Purpose | Status |
|---------|---------|--------|
| `laravel/framework` | Core framework | ✅ Installed |

Additional backend packages will be documented as they are installed.

## Development Tools

| Tool | Version | Purpose |
|------|---------|---------|
| Node.js | v22.14.0 | Frontend runtime |
| npm | 11.6.1 | Package management |
| PHP | 8.3.30 | Backend runtime |
| Composer | 2.8.12 | PHP dependency management |

## Fonts

| Font | Source | Purpose |
|------|--------|---------|
| Plus Jakarta Sans | Google Fonts | Primary typeface |

## What is NOT in the Stack

The following are explicitly **not used** unless requested:

- ❌ TailwindCSS (use vanilla CSS)
- ❌ TypeScript (using JavaScript)
- ❌ Next.js
- ❌ Vue.js
- ❌ PostgreSQL / SQLite (MySQL only)
- ❌ Docker (not configured in MVP)
- ❌ Redis (not in MVP unless needed)

## Environment Variables

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:8000/api
```

### Backend (`backend/.env`)

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=onefidel
DB_USERNAME=root
DB_PASSWORD=
```

Full environment variable documentation is maintained in the respective `.env.example` files.
