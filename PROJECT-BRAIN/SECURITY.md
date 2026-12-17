# OneFidel — Security

## Security Architecture

### Physical Stand QR & Token Security
> [!IMPORTANT]
> Detailed source of truth: [`STAND-PROVISIONING.md`](./STAND-PROVISIONING.md).

- **Public Identification, Not Secret**: The stand's customer QR code and NFC tag contain a random unique token (e.g. `/s/8fK29xLm72QaP91`). This token is public and scannable by any customer. It is **NOT** an authorization credential or an admin secret.
- **Strict Role-Based Authorization**:
  - Scanning by a customer routes only to the public customer loyalty join/view flow.
  - Stand assignment, merchant linking, status changes (`AVAILABLE`, `ACTIVE`, `SUSPENDED`), and configuration are **strictly restricted to authenticated Admin users**.
- **Customer Restrictions**: Customers can NEVER assign stands, change `merchant_id`, alter stand status, add stamps manually, or alter loyalty programs.
- **No Predictable URLs**: Tokens are cryptographically random strings; URLs never use predictable sequences like `/join/ST-007`.

### Temporary QR Stamp Sessions

The stamp transaction flow uses temporary QR codes with the following security requirements:

- **Secure random token**: QR contains a cryptographically secure random token
- **Short expiration**: Token expires after a short duration (seconds/minutes)
- **One-time use**: Each token should be usable only once (preferably)
- **No raw IDs**: QR must NOT contain raw customer IDs or merchant IDs
- **Duplicate protection**: The system must prevent duplicate transactions from the same token

### Authentication Security & OTP Anti-Flooding
> [!IMPORTANT]
> **Core Architecture Decision**: SMS OTP Fraud & Flooding Protection (4-Tier Architecture)

1. **Frontend Cooldown Timer**:
   - When an OTP is requested, disable the "Resend code" button and enforce a strict 60-second visual countdown timer.
   - Prevent any duplicate click or rapid submission during this window.

2. **Backend Rate Limiting (Laravel Throttle / RateLimiter)**:
   - **Per Phone Number**: Maximum 3 OTP requests per hour, and 5 per day per phone number. Any further attempt must be blocked with an informative error message (`"Trop de tentatives. Veuillez réessayer plus tard."`).
   - **Per IP Address**: Maximum 5 OTP requests per minute per IP to mitigate automated script attacks across random numbers.
   - **OTP Code Verification**: Maximum 5 wrong code attempts per OTP before the code is invalidated permanently.

3. **Bot & Abuse Protection**:
   - Cloudflare Turnstile / Invisible reCAPTCHA on the OTP request endpoint to prevent automated headless bots from draining SMS credits.

4. **Persistent Sessions & Cost Optimization**:
   - Maintain persistent authenticated sessions (Remember me / Long-lived session) for customers so they never re-request an OTP on recurring store visits unless explicitly logged out.
   - Hard spending caps configured on the SMS provider dashboard (Twilio/Infobip/local gateway).
   - Session invalidation on explicit logout.
   - Secure token storage.

### API Security

- CORS properly configured
- Input validation on all endpoints (Laravel Form Requests)
- Rate limiting on sensitive endpoints (authentication, OTP)
- CSRF protection where applicable
- SQL injection prevention (Eloquent ORM parameterized queries)
- XSS prevention

### Data Security

- Sensitive data encrypted at rest: TODO / NOT DEFINED YET
- Passwords hashed (bcrypt/argon2)
- API keys and secrets in environment variables (never committed)
- `.env` files excluded from version control

### Authorization

- Role-based access control (Customer / Merchant / Admin)
- Endpoint-level authorization
- Resource-level authorization (merchants can only access their own data)

### Transaction Integrity

- All stamp transactions recorded with full audit trail
- Duplicate transaction protection
- Transaction history immutable

## Security Implementation Details

**TODO / NOT DEFINED YET**

Specific security implementations will be defined when features are developed.

## Implementation Status

**No security features have been implemented yet.**
