# OneFidel — Database

## Database Engine

**MySQL** is the primary production database.

## Conceptual Entities

The following entities are planned for the OneFidel database. These are **conceptual only** — no migrations, models, or schemas have been created yet.

| Entity | Description |
|--------|-------------|
| **Users** | Base user accounts (may unify auth across roles) |
| **Customers** | End-users who collect stamps and redeem rewards |
| **Merchants** | Businesses that offer loyalty programs |
| **Merchant Users** | Staff/employees of a merchant with dashboard access |
| **Stands** | Physical NFC+QR stands (`stand_id`, `customer_token`, `merchant_id`, `status`, `type`) |
| **Loyalty Programs** | Merchant-defined loyalty rules (e.g., 50 DH = 1 stamp) |
| **Customer Loyalty Accounts** | A customer's stamp balance for a specific merchant |
| **Rewards** | Rewards defined by merchants (e.g., "Free Coffee" at 10 stamps) |
| **Loyalty Transactions** | Individual stamp transactions with purchase amounts |
| **Stamp Sessions** | Temporary QR-based stamp sessions |
| **Notifications** | System and user notifications |
| **Activity Logs** | Audit trail of system activity |

> Note: **No Activation Code** entity is used for the MVP stand assignment flow (see [`STAND-PROVISIONING.md`](./STAND-PROVISIONING.md)).

## Conceptual Identifiers

| Identifier | Purpose |
|------------|---------|
| Customer ID | Unique identifier for a customer |
| Merchant ID | Unique identifier for a merchant/business |
| Merchant User ID | Unique identifier for a merchant staff member |
| Stand ID | Unique permanent identifier for a physical stand (`ST-001`, `ST-002`...) |
| Customer Token | Random unique token for stand QR/NFC routing (`8fK29xLm72QaP91`) |
| Loyalty Program ID | Unique identifier for a loyalty program |
| Reward ID | Unique identifier for a reward |
| Transaction ID | Unique identifier for a stamp transaction |
| Temporary Stamp Session Token | Short-lived token for QR stamp sessions |

## Database Schema

**TODO / NOT DEFINED YET**

The complete database schema (tables, columns, relationships, indexes) will be defined when feature development begins.

## Migrations

**TODO / NOT DEFINED YET**

No migrations have been created. Migrations will be created as features are developed.

## Seeders

**TODO / NOT DEFINED YET**

## Entity Relationships

**TODO / NOT DEFINED YET**

High-level expected relationships:
- A Merchant has many Merchant Users
- A Merchant has many Loyalty Programs
- A Loyalty Program has many Rewards
- A Customer has many Customer Loyalty Accounts
- A Customer Loyalty Account belongs to one Customer and one Loyalty Program
- A Loyalty Transaction belongs to one Customer Loyalty Account
- A Stand belongs to one Merchant

Detailed ERD will be created when database implementation begins.
