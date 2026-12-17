# OneFidel — User Roles

## Roles Overview

The OneFidel platform has three distinct user roles:

| Role | Interface | Description |
|------|-----------|-------------|
| **Customer** | Customer Web / PWA | End-user who collects stamps and redeems rewards |
| **Merchant** | Merchant Web Dashboard | Business owner/staff managing loyalty programs |
| **Admin** | Admin Web Dashboard | OneFidel platform administrator |

## Customer

- Joins merchant loyalty programs (via NFC/QR scan)
- Collects stamps through purchases
- Views stamp balance and history
- Redeems rewards
- Authenticates via phone number + OTP

### Customer Permissions

**TODO / NOT DEFINED YET**

## Merchant

- Creates and manages loyalty programs
- Initiates stamp transactions
- Manages merchant stand(s)
- Views transaction history and analytics
- Manages merchant staff/users

### Merchant User Sub-Roles

**TODO / NOT DEFINED YET**

Questions:
- Are there different permission levels for merchant users (owner vs. employee)?
- Can employees only stamp, while owners manage settings?

## Admin

- Manages the entire OneFidel platform
- Oversees all merchants and customers
- Manages stand activations
- Views platform-wide analytics
- Handles disputes and support

### Admin Permission Levels

**TODO / NOT DEFINED YET**

Questions:
- Is there a single admin, or multiple admin users?
- Are there different admin permission levels (super admin, support, etc.)?

## Role Separation

Each role has its own:
- Web interface
- API endpoint group
- Authentication flow
- Authorization rules

A user should NOT be able to access an interface that does not match their role.

## Implementation Status

**No roles or permissions have been implemented yet.**
