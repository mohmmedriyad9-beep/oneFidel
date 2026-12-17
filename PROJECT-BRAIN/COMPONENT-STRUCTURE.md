# OneFidel — Component Structure

## Frontend Component Organization

```
frontend/src/
├── components/           ← Reusable UI components
│   ├── common/           ← Shared across all interfaces (buttons, inputs, etc.)
│   ├── customer/         ← Customer-specific components
│   ├── merchant/         ← Merchant-specific components
│   └── admin/            ← Admin-specific components
├── pages/                ← Page-level components
│   ├── customer/         ← Customer pages
│   ├── merchant/         ← Merchant pages
│   └── admin/            ← Admin pages
├── services/             ← API service layer
├── styles/               ← CSS files
└── assets/               ← Static assets
```

## Component Guidelines

- Components should be **reusable** where possible
- Each component should have a **single responsibility**
- Page components orchestrate layout; reusable components handle UI elements
- Styling uses **vanilla CSS** (no Tailwind unless explicitly requested)
- Components follow the naming conventions documented in `NAMING-CONVENTIONS.md`

## Implemented Components

### Pages
- `C01Welcome.jsx` (`frontend/src/pages/customer/C01Welcome.jsx`) — Customer C01 Welcome / Entry Page with embedded abstract digital loyalty stamp card visual.
- `c01Welcome.css` (`frontend/src/pages/customer/c01Welcome.css`) — Mobile-first scoped stylesheet for C01.
- `C02PhoneEntry.jsx` (`frontend/src/pages/customer/C02PhoneEntry.jsx`) — Customer C02 Phone Number Entry / Welcome Login page.
- `c02PhoneEntry.css` (`frontend/src/pages/customer/c02PhoneEntry.css`) — Mobile-first scoped stylesheet for C02.
- `C15JoinMerchant.jsx` (`frontend/src/pages/customer/C15JoinMerchant.jsx`) — Customer C15 Join Merchant page (QR/NFC entry) with 5 states.
- `c15JoinMerchant.css` (`frontend/src/pages/customer/c15JoinMerchant.css`) — Mobile-first scoped stylesheet for C15.

### Services
- `api.js` (`frontend/src/services/api.js`) — Base axios instance for Laravel API communication.
- `merchantService.js` (`frontend/src/services/merchantService.js`) — Merchant join data API client with mock fallback.

## Component Library

**TODO / NOT DEFINED YET**

Shared component library (buttons, inputs, cards, modals, etc.) will be extracted as common patterns emerge across future pages.

## Implementation Status

**C01 Welcome Page and C15 Join Merchant implemented.** Common/reusable component library remains TODO.
