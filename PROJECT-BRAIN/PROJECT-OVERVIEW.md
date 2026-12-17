# OneFidel — Project Overview

## What is OneFidel?

OneFidel is a digital loyalty platform for local businesses.

The platform replaces traditional paper loyalty cards with digital loyalty programs, connecting customers and merchants through a modern, seamless experience.

## Platform Model

```
Customers
    ↕
OneFidel
    ↕
Businesses / Merchants
```

## MVP Scope

The initial MVP delivers three web interfaces:

| Interface | Type | Description |
|-----------|------|-------------|
| **Customer Web / PWA** | Web application | Customer-facing loyalty experience |
| **Merchant Web Dashboard** | Web application | Merchant management and stamp operations |
| **Admin Web Dashboard** | Web application | Platform administration and oversight |

## What is NOT in the MVP

The following are **explicitly excluded** from the initial MVP:

- ❌ Customer mobile application (native)
- ❌ Apple Wallet integration
- ❌ Google Wallet integration
- ❌ NFC customer loyalty card
- ❌ POS/TPE integration
- ❌ Advanced analytics

These may be considered for future expansion but must NOT be implemented unless explicitly requested.

## Physical Merchant Stand

The MVP includes a physical merchant stand containing:

```
NFC + QR
```

The stand is used primarily for **customer onboarding** — joining a merchant's loyalty program.

The customer can scan or tap the merchant stand to access the merchant's OneFidel joining flow.

## Loyalty Model

The MVP uses **purchase-amount-based loyalty** (not visit-based).

Example:
```
50 DH = 1 Stamp
10 Stamps = Free Coffee (example reward)
```

The merchant controls the loyalty rule and reward.

## Business Context

- Target market: Local businesses (Morocco / Francophone markets)
- Currency: Moroccan Dirham (DH)
- Primary language direction: French-first where applicable
- Platform feel: Modern SaaS, premium, trustworthy, mobile-first

## Project Status

**Current phase:** Project initialization (scaffolding + documentation only)

No product features have been developed yet.
