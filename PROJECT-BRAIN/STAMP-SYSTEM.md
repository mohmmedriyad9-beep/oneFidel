# OneFidel — Stamp System

## Stamp Type

**Purchase-amount-based stamps** (not visit-based).

## Stamp Calculation Rule

The merchant defines a ratio:

```
[Amount] DH = 1 Stamp
```

### Calculation Formula

```
stamps_earned = floor(purchase_amount / amount_per_stamp)
```

### Example (50 DH per stamp)

| Purchase Amount | Calculation | Stamps Earned |
|----------------|-------------|---------------|
| 30 DH | floor(30 / 50) = 0 | 0 |
| 50 DH | floor(50 / 50) = 1 | 1 |
| 70 DH | floor(70 / 50) = 1 | 1 |
| 100 DH | floor(100 / 50) = 2 | 2 |
| 120 DH | floor(120 / 50) = 2 | 2 |
| 150 DH | floor(150 / 50) = 3 | 3 |

### Critical Rule

> **Stamp calculation is performed EXCLUSIVELY by the backend (Laravel).**
> The frontend must never be the authority for calculating stamps.

## Stamp Transaction Flow

```
Merchant
   ↓
"+ Ajouter un Stamp"
   ↓
Temporary QR generated
   ↓
Customer scans QR
   ↓
Customer is identified
   ↓
Merchant enters purchase amount
   ↓
Backend calculates stamps
   ↓
Customer confirms
   ↓
Transaction is created
   ↓
Stamp balance is updated
```

## Temporary QR Security

The temporary QR used for stamp transactions should:

- Contain a **secure random token** (not raw IDs)
- Have a **short expiration** (seconds/minutes)
- Be **one-time use** (preferably)
- NOT contain raw customer IDs
- NOT contain raw merchant IDs

## Transaction Integrity

- **Duplicate transaction protection**: Prevent the same QR/token from being used twice
- **Transaction history**: All transactions must be recorded
- **Audit trail**: Who, when, how much, how many stamps

## Stamp Balance

**TODO / NOT DEFINED YET**

Questions:
- Does the balance reset after reward redemption?
- Can stamps expire?
- Can stamps be manually adjusted by the merchant?
- Can stamps be reversed/cancelled?

## Implementation Status

**No stamp system has been implemented yet.**
