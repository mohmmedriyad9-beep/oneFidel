# OneFidel — TODO

## Awaiting Instructions

The following items are documented but **not yet requested for implementation**.

Development will proceed **page by page** based on explicit instructions.

---

## Authentication

- [x] Customer authentication backend (Phone Normalization + OTP + 4-Tier Rate Limiting)
- [ ] Customer authentication UI (C03 OTP Verification pending)
- [ ] Merchant authentication
- [ ] Admin authentication
- [x] Session management & Token strategy (Laravel Sanctum Bearer tokens)

## Customer

- [x] C01 Customer Welcome / Entry Page
- [x] C02 Phone Number Entry
- [ ] C03 OTP Verification
- [ ] C04 Account Created Confirmation
- [ ] C05 Returning User Session Check
- [ ] C06 Customer Home / Loyalty Cards Overview
- [ ] Customer onboarding flow
- [ ] Customer dashboard
- [ ] Stamp balance view
- [ ] Transaction history
- [ ] Reward redemption
- [ ] Customer profile

## Merchant

- [ ] Merchant onboarding
- [ ] Merchant dashboard
- [ ] Stamp transaction flow ("+ Ajouter un Stamp")
- [ ] Temporary QR generation
- [ ] Customer list
- [ ] Loyalty program configuration
- [ ] Transaction history
- [ ] Stand management
- [ ] Merchant staff management

## Admin

- [ ] Admin dashboard
- [ ] Merchant management
- [ ] Customer management
- [ ] Stand stock provisioning (`ST-xxx`, unique tokens, QR generation)
- [ ] Stand inventory table (`Admin → Stands` with status, actions, QR)
- [ ] Stand merchant assignment via QR scanning (`Merchant → Ajouter un Stand`)
- [ ] Platform analytics
- [ ] Transaction oversight

## Database

- [ ] Define complete schema
- [ ] Create migrations
- [ ] Create models
- [ ] Define relationships
- [ ] Create seeders

## API

- [ ] Define API response format
- [ ] Create authentication endpoints
- [ ] Create customer endpoints
- [ ] Create merchant endpoints
- [ ] Create admin endpoints
- [ ] Create stamp transaction endpoints
- [ ] API versioning decision
- [ ] Rate limiting configuration

## Security

- [ ] OTP delivery method decision
- [ ] QR token implementation
- [ ] Session duration configuration
- [ ] Rate limiting implementation

## Design

- [ ] Component library (buttons, inputs, cards, etc.)
- [ ] Spacing and layout system
- [ ] Icon system decision
- [ ] Responsive breakpoints

## Infrastructure

- [ ] Production deployment strategy
- [ ] CI/CD pipeline
- [ ] Environment configuration (staging, production)

---

> **IMPORTANT**: Do not implement any of these items until explicitly instructed.
