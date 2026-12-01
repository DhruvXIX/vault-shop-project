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

## Phase 0 status

- Monorepo scaffolded
- Design tokens and initial storefront shell
- Prisma schema drafted from plan
- Money helpers + Vitest tests
- Seed script with 2 stores, 5 products, 1 paid order + ledger entries

## Next

Phase 1: real storefront routes, search/filter, store/product pages. Phase 2: auth, roles, store onboarding, product CRUD. See `C:\Users\Dhruv\.opencode\plan\vault-media-marketplace` for full plan.
