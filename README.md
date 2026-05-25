# GLP-1 Eligibility Screening

A 15-screen conditional eligibility form for GLP-1 weight-loss medication screening.

## Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript 5, Zustand, Tailwind 4
- **Backend**: NestJS 11, Prisma 6, PostgreSQL 15
- **Testing**: Vitest 4 (unit), Playwright (E2E)
- **Monorepo**: pnpm workspaces

## Prerequisites

- Node.js 20+
- pnpm 9+
- Docker (for PostgreSQL)

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Start the database
docker compose up -d

# 3. Set up the API environment
cp apps/api/.env.example apps/api/.env

# 4. Run database migrations
pnpm --filter api db:push

# 5. Start the API (terminal 1)
pnpm dev:api

# 6. Start the web app (terminal 2)
pnpm dev:web
```

Open [http://localhost:3000](http://localhost:3000).

## Running Tests

```bash
# Unit tests (shared + API)
pnpm test

# Unit tests with coverage (shared evaluator)
pnpm --filter shared test:coverage

# E2E tests (requires running servers + DB)
pnpm test:e2e
```

## Architecture

```
phoenix/
├── apps/web/          # Next.js 15 — routes: / and /form/[screen]
├── apps/api/          # NestJS 11 — POST /api/session/start, POST /api/session/answer, GET /api/session/:id
├── packages/shared/   # Form schema + eligibility evaluator (pure function)
└── e2e/               # Playwright specs
```

**Key design decision**: The eligibility evaluator lives in `packages/shared` as a pure function with zero framework dependencies. This makes it trivially testable and importable by both frontend and backend.

**State management**: Zustand with `persist` middleware (localStorage). Session ID is stored client-side; on every page load the server state is fetched and reconciled to handle concurrent users and tab refreshes.

**URL-driven screens**: Each screen has a URL (`/form/screen-7`). On refresh, the session is restored from the API, ensuring the user lands back on the correct screen with all prior answers intact.

## API

| Method | Path                  | Description                                                      |
| ------ | --------------------- | ---------------------------------------------------------------- |
| POST   | `/api/session/start`  | Create session, returns `{ sessionId, screen }`                  |
| POST   | `/api/session/answer` | Save answer, returns `{ screen }` or `{ done, outcome, reason }` |
| GET    | `/api/session/:id`    | Return current state for session                                 |

## Accessibility

- All form controls have associated `<label>` elements
- `<fieldset>` + `<legend>` for radio/checkbox groups
- `role="alert"` on validation errors, `aria-invalid` on invalid inputs
- Skip-to-content link in layout
- Full keyboard navigation
- WCAG 2.1 AA compliant focus indicators
