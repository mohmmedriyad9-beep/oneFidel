# OneFidel — Admin Flow

## Admin Role

The Admin manages the entire OneFidel platform through a dedicated web dashboard.

## Admin Dashboard Features

### 1. Stand Provisioning & Stock Management
> [!IMPORTANT]
> Detailed specification in [`STAND-PROVISIONING.md`](./STAND-PROVISIONING.md).

- **Stock Creation**: Admin navigates to `Stands → Create / Provision Stands` and enters a Quantity (e.g. `10`).
- **Automatic ID & Token Generation**: Backend generates sequential permanent Stand IDs (`ST-001`...`ST-010`), random unique customer tokens (e.g. `8fK29xLm72QaP91`), and QR codes.
- **Stand Inventory Table**: Shows Stand ID, Merchant, Status (`AVAILABLE`, `ACTIVE`, `SUSPENDED`), Type (`NFC + QR`), QR preview, Creation date, Assignment date, and Action buttons.
- **Download / Print**: Admin downloads/prints QR codes to physically attach them to stands.

### 2. Merchant Stand Assignment Flow
- Admin navigates to `Merchant → [Merchant Name] → Ajouter un Stand`.
- Admin scans the existing QR code on the physical stand.
- Backend resolves QR token → Stand detected (e.g. `ST-007`, status: `AVAILABLE`).
- Admin confirms: "Associer à [Merchant Name]".
- Stand status transitions to `ACTIVE`, and `merchantId` is set to the merchant.
- **No Activation Code is required.** No typing of Stand IDs required.

### 3. Other Core Admin Features
- View and manage all merchants
- View and manage all customers
- Platform-wide analytics and transaction oversight
- Manage admin users and system configuration

## Admin Authentication

**TODO / NOT DEFINED YET**

## Admin Authorization

**TODO / NOT DEFINED YET**

Questions:
- Is there a single admin or multiple admin users?
- Are there different admin permission levels?
- Is there a super admin role?

## Admin Onboarding

**TODO / NOT DEFINED YET**

Questions:
- How is the first admin account created?
- Who creates additional admin accounts?

## Implementation Status

**No admin flows have been implemented yet.**
