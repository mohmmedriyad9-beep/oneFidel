# OneFidel — Stand Provisioning & QR/NFC Architecture
# IMPORTANT PROJECT-BRAIN RULE

This is a **CORE ARCHITECTURE DECISION** for OneFidel.

**DO NOT** change, simplify, or replace this architecture unless explicitly instructed by the project owner.

---

## 1. Physical Stands — Stock Provisioning

OneFidel may receive physical stands from the manufacturer **WITHOUT** any OneFidel Stand ID.

Example:

10 physical stands arrive:
- Stand #1
- Stand #2
- ...
- Stand #10

The OneFidel system is responsible for provisioning them.

In the **Admin Dashboard**:
`Stands` → `Create / Provision Stands`

Admin can enter:
- **Quantity**: `10`

The backend automatically creates:
- `ST-001`
- `ST-002`
- `ST-003`
- ...
- `ST-010`

### Stand ID Rules
- Each Stand ID must be **unique and permanent**.
- The Stand ID belongs to the **physical stand** and does **NOT** belong to a merchant.
- A stand starts with:
  ```json
  {
    "status": "AVAILABLE",
    "merchantId": null
  }
  ```

---

## 2. One QR Code Per Physical Stand

> [!IMPORTANT]
> Each physical OneFidel stand must have **ONLY ONE** visible customer QR code.
> **DO NOT** require two visible QR codes on the stand.

The same QR code must be usable to identify the stand for the OneFidel system.

Example:
- **Physical Stand**: `ST-007`
- **QR**: `https://onefidel.com/s/8fK29xLm72QaP91`

### Token Security Rule
- The QR token must be **unique and randomly generated**.
- **Do NOT** use predictable URLs such as `/join/ST-007`.
- Use a secure random token instead (e.g., `/s/8fK29xLm72QaP91`).
- The QR is public and can be scanned by customers.
- The QR itself is **NOT** an authorization credential.

---

## 3. NFC

The NFC tag on the physical stand should point to the **SAME** customer destination/token as the QR.

Example:
- **QR** → `https://onefidel.com/s/8fK29xLm72QaP91`
- **NFC** → `https://onefidel.com/s/8fK29xLm72QaP91`

Therefore:
```
QR + NFC
   ↓
same Stand
   ↓
same token
   ↓
same OneFidel routing logic
```

**Do NOT** create a second visible QR only for administration.

---

## 4. Database Model

A Stand conceptually contains:

```typescript
Stand {
  id: string | number;
  standId: string;         // e.g., "ST-007"
  customerToken: string;   // e.g., "8fK29xLm72QaP91"
  merchantId: string | null;
  status: "AVAILABLE" | "ACTIVE" | "SUSPENDED";
  type: "NFC_QR";
  createdAt: timestamp;
  activatedAt: timestamp | null;
}
```

### Initial State (In Stock):
```json
{
  "standId": "ST-007",
  "customerToken": "8fK29xLm72QaP91",
  "merchantId": null,
  "status": "AVAILABLE",
  "type": "NFC_QR"
}
```

### After Assignment:
```json
{
  "standId": "ST-007",
  "customerToken": "8fK29xLm72QaP91",
  "merchantId": "merchant_cafe_atlas",
  "status": "ACTIVE",
  "type": "NFC_QR"
}
```

- `customerToken`: Identifies and routes to the stand.
- `merchantId`: Identifies the merchant currently associated with that stand.

---

## 5. Merchant Assignment Flow

The standard workflow is:

1. OneFidel receives 10 physical stands.
2. Admin provisions 10 stands in the Admin Dashboard.
3. System generates `ST-001` ... `ST-010`.
4. System generates a unique customer token for each stand.
5. System generates a QR code for each stand.
6. Admin downloads/prints the QR codes.
7. Each QR is physically attached to its corresponding stand.
8. The stands remain `AVAILABLE` in stock.

Example:
- `ST-001` → `QR-001`
- `ST-002` → `QR-002`
- `ST-003` → `QR-003`
- ...
- `ST-010` → `QR-010`

### Later: Merchant Association
Merchant "Café Atlas" is created.

Admin opens:
`Merchant` → `Café Atlas` → `Ajouter un Stand`

Admin scans the existing QR code on the physical stand:
```
Admin scans QR on physical stand
       ↓
Backend resolves QR token
       ↓
ST-007 detected (status = AVAILABLE)
       ↓
Admin sees: "Stand ST-007 détecté"
       ↓
"Associer à Café Atlas"
       ↓
After confirmation:
ST-007 → merchantId = Café Atlas, status = ACTIVE
```

- There is **NO need** to manually type `ST-007`.
- There is **NO need** to generate a new QR.
- There is **NO need** to create a second visible QR.

---

## 6. Security

> [!IMPORTANT]
> The QR code is **NOT** an authorization mechanism.
> Anyone may scan the public QR.

- Scanning the QR can identify the stand and open the appropriate OneFidel customer flow.
- However, assigning a stand to a merchant is an **ADMIN-ONLY** operation.

### Scanning Behavior:
- **Customer scans QR**: Allowed → Opens customer loyalty flow.
- **Admin scans QR while authenticated**: Allowed → Identifies the stand → Can access the Admin stand-assignment flow.

### Normal customer must NEVER be able to:
- Assign a stand
- Change `merchantId`
- Activate a stand
- Deactivate a stand
- Change loyalty program
- Add stamps manually
- Modify stand configuration

All sensitive operations **MUST** be protected by backend authentication, authorization, and role checks.
- Do NOT rely on hiding the QR.
- Do NOT treat the QR token as an admin secret.

---

## 7. Customer Flow

After `ST-007` is associated with Café Atlas:

Customer scans the **SAME** QR:
```
QR
 ↓
customerToken
 ↓
ST-007
 ↓
Café Atlas
 ↓
Café Atlas Loyalty Program
 ↓
Customer Join / Loyalty flow
```

The customer sees:
- Café Atlas
- 50 DH = 1 Stamp
- 8 Stamps = 1 Café offert

The customer does **NOT** see or use:
- Activation Code
- Admin token
- Internal provisioning information
- Merchant assignment controls

---

## 8. Important: No Activation Code for this MVP Flow

For the current OneFidel architecture, **DO NOT** make Activation Code a required part of the merchant assignment flow.

We are **NOT** using:
- Merchant enters Activation Code
- OR Admin creates an Activation Code for every merchant.

Instead:
```
Physical Stand
      ↓
OneFidel provisions Stand ID
      ↓
One QR
      ↓
Admin scans QR
      ↓
Stand detected
      ↓
Admin associates Stand with Merchant
```

If an activation mechanism is ever needed in the future, it must be added without breaking this existing architecture.

---

## 9. Important Conceptual Distinction

Keep these concepts strictly separated:

| Concept | Description |
|---------|-------------|
| **STAND ID** | Example: `ST-007`. Internal permanent identity of the physical stand. |
| **CUSTOMER TOKEN** | Random unique token used by QR/NFC routing. Publicly scannable. NOT an authorization credential. |
| **MERCHANT ID** | Identifies the merchant account. Stand becomes associated with this merchant after Admin assignment. |
| **QR** | Physical representation of the customer token. One QR per physical stand. |
| **NFC** | Points to the same customer destination/token as the QR. |

There is **NO Activation Code** required for the current MVP assignment flow.

---

## 10. Required Admin UI

`Admin` → `Stands` table contains:
- **Stand ID** (e.g. `ST-001`)
- **Merchant** (e.g. `Café Atlas` or `—`)
- **Status** (`AVAILABLE`, `ACTIVE`, `SUSPENDED`)
- **Type** (`NFC + QR`)
- **QR**
- **Created date**
- **Assigned date**
- **Actions**

### Example Table:
| Stand ID | Merchant | Status | Type | Actions |
|----------|----------|--------|------|---------|
| `ST-001` | — | `AVAILABLE` | NFC + QR | Scan / Assign to Merchant, View QR, Download QR |
| `ST-002` | — | `AVAILABLE` | NFC + QR | Scan / Assign to Merchant, View QR, Download QR |
| `ST-003` | Café Atlas | `ACTIVE` | NFC + QR | View, Change Merchant, Suspend, View QR |

### Bulk Provisioning Button:
`+ Provisionner des Stands`
- Quantity input (e.g. `10`)
- Backend creates 10 stands:
  - Generates unique Stand IDs (`ST-001`, `ST-002`, ...)
  - Generates unique random tokens
  - Generates QR codes
  - Stores records in database with `status = AVAILABLE`

---

## 11. Core Business Rule

> [!TIP]
> The physical stand is provisioned **ONCE**.
> The merchant assignment can happen **LATER**.
> The QR/NFC identity remains associated with the physical stand.

Example:
```
ST-007 → QR/NFC → Café Atlas
```

If the stand is later moved from Café Atlas to another merchant, the same physical stand can be reassigned by Admin:
```
ST-007 → New Merchant → ACTIVE
```
The physical identity and QR of `ST-007` do not change.

---

## 12. Final Architecture Summary

```
Physical Stand
      ↓
Stand ID (ST-xxx)
      ↓
Unique Random Customer Token
      ↓
ONE QR + NFC
      ↓
Admin can scan QR to identify the stand
      ↓
Admin assigns stand to Merchant
      ↓
Merchant becomes associated with Stand
      ↓
Customer scans SAME QR / taps SAME NFC
      ↓
OneFidel resolves Stand
      ↓
OneFidel resolves Merchant
      ↓
Customer joins Merchant Loyalty Program
```

**This architecture is the source of truth for all future OneFidel development.**
Before implementing any Stand, QR, NFC, Merchant assignment, or Admin feature, check this architecture first.
Do NOT introduce a second visible QR or mandatory Activation Code unless explicitly requested.
