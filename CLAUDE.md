# CLAUDE.md

This file guides AI coding agents when working in this repository.

## Project Overview

**Base** is a template repository for bootstrapping future projects with:

- **Backend** (`apps/back`): NestJS API + TypeORM + Postgres (Supabase Postgres)
- **Frontend** (`apps/front`): Next.js (App Router) + React + TailwindCSS
- **Auth**: Better Auth (self-hosted; sessions stored in Postgres)
- **Authorization**: RBAC (roles + permissions + scopes), enforced in the backend
- **Monorepo**: pnpm workspaces + Turbo

This repo intentionally avoids product-specific business domains and vendor-specific integrations beyond the baseline stack.

---

## Docs entry points

- **Template scope** (not a product scope): `docs/scope/scope-v1.md`
- **Better Auth integration**: `docs/setup/SETUP-BETTER-AUTH.md`
- **Auth transport contract** (Bearer-first for protected endpoints): `docs/setup/AUTH-TRANSPORT-CONTRACT.md`
- **RBAC model**: `docs/security/RBAC-SECURITY-MODEL.md`
- **CI/CD**: `docs/setup/CI-CD.md`
- **Local Supabase**: `docs/setup/LocalDockerSupabase.md`

---

## Architecture principles

### Principle 1 — Supabase is Postgres hosting only

Avoid coupling core app logic to Supabase-specific product features.

Use it as:

- hosted Postgres
- maybe connection pooling

Not as:

- auth center
- business workflow engine

### Principle 2 — Keep external integrations isolated

When adding external systems, keep them behind a dedicated module boundary (`integrations/*`) with:

- typed clients
- normalized errors
- retries only for safe/idempotent operations
- clear logging

---

## Repository organization

- **Monorepo root**: `package.json` (name: `base`)
- **Apps**: `apps/front`, `apps/back`
- **Packages**: `packages/*` (shared config and shared logic)
- **Default DB schema**: `base` (see `DATABASE_SCHEMA`)

---

## Common development commands

### Root

```bash
pnpm dev
pnpm build
pnpm lint
pnpm typecheck
pnpm test
```

### Backend (`apps/back`)

```bash
pnpm dev
pnpm migration:run
```

### Frontend (`apps/front`)

```bash
pnpm dev
pnpm build
pnpm start
```

---

## Backend guidelines (NestJS + TypeORM)

- **Migrations only**: keep `synchronize: false`, use TypeORM migrations for schema changes.
- **DTOs must be classes** (not TS types/interfaces) for OpenAPI tooling.
- **User-facing errors must be i18n keys** (not hardcoded strings).

---

## Frontend guidelines (Next.js)

- Prefer Server Components by default; use Client Components only when needed.
- Frontend guards are **UX**; backend guards are **security**.

---

## Environment notes

- Backend validates env vars via `apps/back/src/resources/app/env.schema.ts`.
- Email delivery is via **SMTP** (see `apps/back/src/lib/email.ts` and `apps/back/.env.example`).
