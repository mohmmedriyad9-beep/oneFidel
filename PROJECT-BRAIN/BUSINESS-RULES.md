# OneFidel — Business Rules

## Core Business Rule: Purchase-Amount-Based Loyalty

OneFidel uses **purchase-amount-based loyalty**, NOT visit-based loyalty.

### Stamp Calculation

The merchant defines a rule:

```
[Amount in DH] = 1 Stamp
```

Example: `50 DH = 1 Stamp`

Stamps are calculated by **integer division** (floor):

| Purchase Amount | Stamps Earned | Explanation |
|----------------|---------------|-------------|
| 30 DH | 0 stamps | 30 < 50 |
| 50 DH | 1 stamp | 50 / 50 = 1 |
| 70 DH | 1 stamp | 70 / 50 = 1 (remainder discarded) |
| 100 DH | 2 stamps | 100 / 50 = 2 |
| 120 DH | 2 stamps | 120 / 50 = 2 |
| 150 DH | 3 stamps | 150 / 50 = 3 |

### Critical Rule

> **The loyalty calculation MUST be handled by Laravel/backend.**
> The frontend must NEVER be the final authority for stamp calculation.

## Reward Rules

The merchant defines rewards based on stamp count:

```
[N Stamps] = [Reward]
```

Example: `10 Stamps = Free Coffee`

### Reward Redemption Rules

**TODO / NOT DEFINED YET**

Questions to be answered:
- Does the stamp balance reset after redemption?
- Can a customer accumulate beyond the reward threshold?
- Can a merchant offer multiple reward tiers?
- Is there an expiration on stamps?

## Merchant Controls

The merchant controls:
- The amount-per-stamp ratio (e.g., 50 DH per stamp)
- The reward definition (e.g., "Free Coffee")
- The stamps required for a reward (e.g., 10)

### Can Merchants Change Their Rules?

**TODO / NOT DEFINED YET**

## Transaction Rules

**TODO / NOT DEFINED YET**

Questions:
- Can a transaction be reversed/cancelled?
- Who can reverse a transaction?
- Is there a time limit for reversals?

## Currency

- Primary currency: **Moroccan Dirham (DH)**
- Additional currencies: TODO / NOT DEFINED YET
