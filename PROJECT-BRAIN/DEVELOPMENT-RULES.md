# OneFidel — Development Rules

## Before Every Development Task

Before implementing any requested feature or page:

1. ✅ Read `PROJECT-BRAIN/` documentation
2. ✅ Read relevant architecture documentation
3. ✅ Read `DESIGN-REFERENCE/`
4. ✅ Check existing implementation
5. ✅ Check existing routes (`ROUTES.md` + code)
6. ✅ Check existing components (`COMPONENT-STRUCTURE.md` + code)
7. ✅ Check existing API structure (`API.md` + code)
8. ✅ Check existing database structure (`DATABASE.md` + code)
9. ✅ Follow established naming conventions (`NAMING-CONVENTIONS.md`)
10. ✅ Modify existing code instead of creating duplicates

## After Every Development Task

After completing a requested feature or page:

1. ✅ Update `COMPLETED-WORK.md`
2. ✅ Update `TODO.md`
3. ✅ Update `CHANGELOG.md`
4. ✅ Update `README.md` (if project-level changes)
5. ✅ Update other PROJECT-BRAIN documents if the implementation introduces important architectural or business decisions

## Development Principles

### Architecture

- **React.js → Laravel REST API → MySQL** — never deviate
- Frontend communicates with backend exclusively through API calls
- Backend is the single authority for business logic, validation, and data
- Frontend never calculates stamps or modifies business data directly

### Code Quality

- Clean, readable code
- Reusable components
- Meaningful variable and function names
- Separation of concerns
- Clear folder structure
- API separation (services layer)
- Environment variables for configuration
- Secure authentication architecture
- Input validation
- Error handling
- Maintainability
- Scalability appropriate for MVP

### Design Consistency

- Follow `DESIGN-REFERENCE/DESIGN-REFERENCE.md`
- Use only documented colors
- Use only Plus Jakarta Sans font
- **Light mode only** — no dark mode
- Respect logo and icon assets
- Maintain visual consistency between pages

### What NOT to Do

- ❌ Do NOT over-engineer
- ❌ Do NOT install unnecessary packages
- ❌ Do NOT invent requirements
- ❌ Do NOT create features that were not requested
- ❌ Do NOT change the tech stack
- ❌ Do NOT introduce dark mode
- ❌ Do NOT replace fonts or colors
- ❌ Do NOT create duplicate systems

### Conflict Resolution

If a new request conflicts with an existing documented decision:
1. Flag the conflict
2. Reference the existing documentation
3. Wait for explicit instruction before making a breaking change

## Page-by-Page Development

OneFidel is developed **one page/feature at a time**.

- Only implement what is explicitly requested
- Do not assume a documented page should be built automatically
- Wait for explicit instructions: e.g., "Build Customer Login page"
