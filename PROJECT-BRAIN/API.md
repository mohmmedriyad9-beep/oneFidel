# OneFidel — API

## API Architecture

- **Type**: REST API
- **Format**: JSON
- **Base URL (development)**: `http://localhost:8000/api`
- **Base URL (production)**: TODO / NOT DEFINED YET
- **Authentication**: TODO / NOT DEFINED YET (planned: Bearer token)

## Communication Flow

```
React Frontend (axios)
      │
      │  GET / POST / PUT / DELETE
      │  Content-Type: application/json
      │  Accept: application/json
      │
      ↓
Laravel REST API
      │
      │  Validates → Processes → Responds
      │
      ↓
JSON Response
```

## API Response Format

**TODO / NOT DEFINED YET**

Suggested standard response structure (to be confirmed):

```json
{
  "success": true,
  "data": { },
  "message": "Operation successful"
}
```

Error response:

```json
{
  "success": false,
  "message": "Error description",
  "errors": { }
}
```

## Implemented API Endpoints

### Customer Authentication & OTP

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/customer/auth/send-otp` | Public | Normalizes phone (`06/07`, `6/7`, `+212`), enforces 4-tier rate limits, generates OTP |
| `POST` | `/api/customer/auth/verify-otp` | Public | Verifies 4-digit code, auto-registers customer user if new, issues Sanctum Bearer token |
| `GET` | `/api/customer/me` | `Bearer Token` | Retrieves the authenticated customer's profile |

#### `POST /api/customer/auth/send-otp`
- **Request Body**:
  ```json
  { "phone": "0612345678" }
  ```
- **Response 200 (OK)**:
  ```json
  {
    "success": true,
    "message": "Code de vérification envoyé avec succès.",
    "normalized_phone": "+212612345678",
    "formatted_phone": "+212 6 12 34 56 78",
    "cooldown_seconds": 60,
    "debug_code": "1763" // local dev only
  }
  ```
- **Response 429 (Rate Limited / Cooldown)**:
  ```json
  {
    "success": false,
    "message": "Veuillez patienter 52 secondes avant de demander un nouveau code.",
    "retry_after": 52
  }
  ```

#### `POST /api/customer/auth/verify-otp`
- **Request Body**:
  ```json
  { "phone": "0612345678", "code": "1763" }
  ```
- **Response 200 (OK)**:
  ```json
  {
    "success": true,
    "message": "Authentification réussie.",
    "token": "1|abc...",
    "is_new_user": true,
    "user": {
      "id": 1,
      "phone": "+212612345678",
      "formatted_phone": "+212 6 12 34 56 78",
      "name": null,
      "role": "customer"
    }
  }
  ```

### Planned Endpoint Groups

| Group | Prefix | Description |
|-------|--------|-------------|
| Authentication | `/api/auth/*` | Customer/merchant/admin authentication |
| Customer | `/api/customer/*` | Customer-facing operations |
| Merchant | `/api/merchant/*` | Merchant dashboard operations |
| Admin | `/api/admin/*` | Admin dashboard operations |
| Stamps | `/api/stamps/*` | Stamp operations |
| Loyalty | `/api/loyalty/*` | Loyalty program operations |

These are conceptual groupings — final route structure will be defined during development.

## API Versioning

**TODO / NOT DEFINED YET**

## Rate Limiting

**TODO / NOT DEFINED YET**

## Frontend API Service

The frontend uses an axios instance configured in `frontend/src/services/api.js` with:

- Base URL from environment variable (`VITE_API_URL`)
- Default JSON headers
- Interceptors for authentication tokens (future)
- Error handling (future)
