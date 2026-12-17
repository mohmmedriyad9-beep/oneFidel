# OneFidel — Naming Conventions

## General Principles

- Use **meaningful, descriptive names**
- Be **consistent** across the project
- Avoid abbreviations unless universally understood

## Frontend (React)

### Files

| Type | Convention | Example |
|------|-----------|---------|
| Components | PascalCase `.jsx` | `StampCard.jsx` |
| Pages | PascalCase `.jsx` | `CustomerDashboard.jsx` |
| Services | camelCase `.js` | `api.js`, `authService.js` |
| Styles | camelCase `.css` | `stampCard.css`, `global.css` |
| Utilities | camelCase `.js` | `formatDate.js` |
| Constants | camelCase `.js` | `routes.js`, `config.js` |

### Components

| Element | Convention | Example |
|---------|-----------|---------|
| Component names | PascalCase | `StampCard`, `LoyaltyProgress` |
| Props | camelCase | `stampCount`, `merchantName` |
| Event handlers | `handle` + Event | `handleSubmit`, `handleScan` |
| Boolean props | `is`/`has` prefix | `isActive`, `hasReward` |

### CSS

| Element | Convention | Example |
|---------|-----------|---------|
| Class names | kebab-case | `.stamp-card`, `.loyalty-progress` |
| CSS variables | `--of-` prefix | `--of-primary`, `--of-font-body` |
| BEM (if used) | block__element--modifier | `.card__header--active` |

### Directories

| Directory | Convention |
|-----------|-----------|
| Component folders | PascalCase or lowercase |
| Page folders | lowercase |
| Service folders | lowercase |

## Backend (Laravel)

### Files

| Type | Convention | Example |
|------|-----------|---------|
| Models | PascalCase singular | `Customer.php`, `LoyaltyProgram.php` |
| Controllers | PascalCase + `Controller` | `CustomerController.php` |
| Form Requests | PascalCase + `Request` | `StoreTransactionRequest.php` |
| Services | PascalCase + `Service` | `StampCalculationService.php` |
| Migrations | Laravel default (timestamp) | `2024_01_01_create_customers_table.php` |

### Database

| Element | Convention | Example |
|---------|-----------|---------|
| Table names | snake_case plural | `customers`, `loyalty_programs` |
| Column names | snake_case | `first_name`, `stamp_count` |
| Foreign keys | singular_table + `_id` | `customer_id`, `merchant_id` |
| Pivot tables | alphabetical singular | `customer_loyalty_program` |

### API

| Element | Convention | Example |
|---------|-----------|---------|
| Route prefixes | lowercase plural | `/api/customers`, `/api/merchants` |
| Route parameters | camelCase | `/api/customers/{customerId}` |
| JSON keys | snake_case | `stamp_count`, `merchant_name` |

## Environment Variables

| Layer | Convention | Example |
|-------|-----------|---------|
| Frontend (Vite) | `VITE_` prefix, SCREAMING_SNAKE | `VITE_API_URL` |
| Backend (Laravel) | SCREAMING_SNAKE | `DB_DATABASE`, `APP_KEY` |

## Git

| Element | Convention | Example |
|---------|-----------|---------|
| Branch names | kebab-case | `feature/customer-login` |
| Commit messages | Conventional | `feat: add customer login page` |
