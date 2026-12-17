# OneFidel — Authentication

## Customer Authentication

Customer authentication is based on phone number + OTP:

```
Phone Number
      ↓
OTP (One-Time Password)
      ↓
Customer Account
      ↓
Persistent Web Session
```

### Key Principles

- Customer authenticates via phone number
- An OTP is sent to verify the phone number
- After successful verification, a persistent session is created
- The customer should **not** have to manually log in every time if the session remains valid
- Session management is handled by the backend (Laravel)

### OTP Fraud & Abuse Protection Architecture
> [!IMPORTANT]
> Strict rule: See [`SECURITY.md`](./SECURITY.md) for full architecture details.
> 1. **Frontend Cooldown**: 60-second visual countdown timer on resend button; prevents rapid clicks.
> 2. **Backend Rate Limiting**: Max 3 OTP requests/hour and 5/day per phone; max 5 requests/min per IP; max 5 wrong OTP code verification attempts.
> 3. **Bot Protection**: Integration with Cloudflare Turnstile / Invisible reCAPTCHA.
> 4. **Persistent Sessions**: Customer stays logged in; OTP is only requested when session expires or customer explicitly logs out.

### OTP Delivery Method

**Options**:
- SMS (with spending limits & rate limiting)
- WhatsApp
- Development Mock (free simulated OTP during development)

### Session Duration

**TODO / NOT DEFINED YET**

### Token Strategy

**TODO / NOT DEFINED YET**

Options:
- Laravel Sanctum (API tokens)
- JWT
- Session-based

## Merchant Authentication

**TODO / NOT DEFINED YET**

Merchants will need authentication to access the Merchant Dashboard.

## Admin Authentication

**TODO / NOT DEFINED YET**

Admins will need authentication to access the Admin Dashboard.

## Authorization

**TODO / NOT DEFINED YET**

The system must enforce role-based access:
- Customers can only access customer endpoints
- Merchants can only access their own merchant endpoints
- Admins have platform-wide access

## Implementation Status

**No authentication has been implemented yet.**

Authentication will be built when explicitly requested.
