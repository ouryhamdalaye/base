# Base

Template monorepo for future projects:

- **Frontend**: Next.js (App Router) + React + TailwindCSS
- **Backend**: NestJS + TypeORM
- **DB**: Supabase Postgres (Postgres only)
- **Auth**: Better Auth (self-hosted, Postgres-backed sessions)
- **Authorization**: RBAC (roles + permissions + scopes)
- **Monorepo**: pnpm workspaces + Turbo

## Repository structure

```txt
apps/
  back/     # NestJS API
  front/    # Next.js app
packages/
  auth-policy/        # shared password policy
  eslint-config/      # shared eslint config + custom rules
  typescript-config/  # shared tsconfig presets
  utils/              # shared utilities (placeholder)
supabase/             # local supabase config + migrations/seed
docs/                 # architecture, setup, security docs
```

## Quickstart (local dev)

### 1) Start local Supabase

From repo root:

```bash
pnpm db:start
```

### 2) Configure backend env

Copy `apps/back/.env.example` to `apps/back/.env` (or use `.env.local` conventions) and set at minimum:

- `DATABASE_URL`
- `DATABASE_SCHEMA` (default: `base`)
- `BETTER_AUTH_URL`
- `BETTER_AUTH_SECRET`
- `FRONT_URL`
- `BACK_URL`

Optional (only if email delivery is required in your environment):

- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`

### 3) Run backend migrations

From `apps/back`:

```bash
pnpm migration:run
```

### 4) Run apps

From repo root:

```bash
pnpm dev
```

Default ports:

- backend: `http://localhost:3000`
- frontend: `http://localhost:3005`

## Documentation

- `CLAUDE.md`: working agreement for AI coding agents
- `docs/setup/SETUP-BETTER-AUTH.md`: Better Auth integration notes
- `docs/security/RBAC-SECURITY-MODEL.md`: RBAC model and enforcement
- `docs/setup/CI-CD.md`: CI/CD environment model and schema naming
- `docs/setup/LocalDockerSupabase.md`: local Supabase CLI + Docker

## Notes for template consumers

When cloning this repo for a new product:

- update names/domains and CI/CD variables
- update `docs/scope/scope-v1.md` to your product scope
- keep Supabase usage limited to Postgres hosting (avoid coupling to Supabase product features)
