# Vault

Multi-vendor physical media marketplace (South Africa, ZAR). Phase 0 scaffold.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- PostgreSQL + Prisma
- pnpm workspaces + Turborepo
- Vitest for shared money logic

## Structure

```
apps/web          Storefront + future dashboards
packages/db       Prisma schema, migrations, seed, client
packages/shared   Money helpers, Zod schemas, shared types
packages/ui       Shared UI placeholder
```

## Setup

1. Install deps:

```bash
pnpm install
```

2. Create env:

```bash
copy .env.example .env
```

Set `DATABASE_URL` to a local Postgres database.

3. Generate Prisma client and migrate:

```bash
pnpm db:generate
pnpm db:migrate
```

4. Seed sample data:

```bash
pnpm db:seed
```

5. Run the web app:

```bash
pnpm dev
```

Open http://localhost:3000.

## Useful commands

```bash
pnpm typecheck
pnpm test
pnpm db:reset
```

## Progress

- **Phase 0** - monorepo, design tokens, Prisma schema, money helpers + tests, seed data
- **Phase 1** - storefront: home, stores directory with filters, store and product pages, browse/search, open-now hours logic
- **Phase 2** - identity and catalog management: Better Auth (email/password, verification, reset, rate limits),
  role guards, store onboarding and settings, admin store review, product CRUD + archive, R2 image uploads
  with client-side WebP compression, staff invitations, audit log, tested permission policy

## Next

Phase 3: commerce & pickup (cart, checkout, Paystack, orders, pickup codes). See
`C:\Users\Dhruv\.opencode\plan\vault-media-marketplace` for the full plan.

## Optional integrations

- **Image uploads** use Cloudflare R2. Set the `R2_*` variables in `.env` and allow `PUT` from your app
  origin in the bucket's CORS settings. Without R2 keys you can still paste an external image URL.
- **Email** (verification and password reset) uses Resend when `RESEND_API_KEY` is set. In local dev
  without a key, messages are printed to the server console instead.
