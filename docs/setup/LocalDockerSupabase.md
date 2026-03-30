# Local Docker Supabase (Base template)

## 1. Approach: Supabase CLI + Docker

Local Supabase runs via the **Supabase CLI** (`supabase start`). The CLI uses **Docker** to start Postgres, Auth (GoTrue), API (PostgREST), Studio, Storage, Inbucket, etc. There is no custom `Dockerfile` or `docker-compose` in the repo; everything is driven by the CLI and `supabase/config.toml`.

---

## 2. Root scripts and CLI

From the **monorepo root** (`base/package.json`):

| Script        | Command                                | Role |
|---------------|----------------------------------------|------|
| `db:start`    | `pnpm supabase start`                  | Start local Supabase (Docker) |
| `db:stop`     | `pnpm supabase stop`                   | Stop containers |
| `db:reset`    | `pnpm supabase db reset`               | Reset DB and re-run migrations + seeds |
| `db:restart`  | `pnpm supabase stop && pnpm supabase start` | Restart stack |
| `db:pull`     | `pnpm supabase db pull --schema base`   | Pull `base` schema from remote (requires `supabase link` or `--db-url`) |

The **Supabase CLI** is a dev dependency at the root (`"supabase": "^2.19.0"`) and is listed in `pnpm-workspace.yaml` under `onlyBuiltDependencies` so it’s built correctly.

After `pnpm supabase start`, you get **API URL** and **keys** (anon, service_role) from:

```bash
pnpm supabase status
```

Backend and frontend are configured to use the local API URL and these keys (see below).

---

## 3. Supabase config: `supabase/config.toml`

Main local settings:

- **Project id**: `project_id = "base"` (example; change per project).
- **API**: `port = 54921` → local API base URL is `http://127.0.0.1:54921`.
- **DB**: `port = 54922` (direct Postgres), `major_version = 17`.
- **Studio**: `port = 54923`, `api_url = "http://127.0.0.1"`.
- **Inbucket** (email testing): `port = 54924`.
- **Seeding**: `[db.seed]` with `sql_paths = ["./seed.sql"]`; schema is created by migrations, so `db reset` runs migrations then seed.
- **Auth**: `site_url = "http://127.0.0.1:3019"`, redirects allowlisted for `http://localhost:3019/**`; email confirmation uses Inbucket; Google OAuth via `GOOGLE_AUTH_CLIENT_ID` / `GOOGLE_AUTH_SECRET`.
- **Storage**: enabled, 50 MiB limit.
- **Realtime**: disabled.

So “Docker” here means: **Supabase CLI starts and manages all services (Postgres, Auth, API, Studio, Storage, Inbucket) via Docker** according to this config.

---

## 4. Environment variables for local

**Backend** (`apps/back/.env` — use `apps/back/.env.example` as template):

- `DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54922/postgres"` → direct Postgres (port **54922** from config).
- `DATABASE_SCHEMA=base` → app schema (migrations create `base`).
- `SUPABASE_URL="http://127.0.0.1:54921"` → local Supabase API.
- `SUPABASE_SERVICE_ROLE_KEY=` → **service_role** key from `pnpm supabase status` (not anon).

**Frontend** (e.g. `apps/front/.env.local` or `.env`):

- `NEXT_PUBLIC_SUPABASE_URL="http://127.0.0.1:54921"`.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY=` → **anon** key from `pnpm supabase status`.

Next.js image config allows both production Supabase and local:  
`new URL(\`${env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54921'}/**\`)` in `apps/front/next.config.ts`.

So **local Docker Supabase** = backend and front talk to the stack started by `supabase start` on `127.0.0.1:54921`, with Postgres on **54922**.

---

## 5. How apps use Supabase

**Backend (NestJS)**  
- Database access is via **TypeORM** and `DATABASE_URL` (same Postgres as Supabase, schema `base`). Run migrations from `apps/back`: `pnpm migration:run`.
- When the app needs to call the Supabase API (e.g. Auth admin), it uses `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from env.

**Frontend (Next.js)**  
- Env is defined in `apps/front/src/lib/client.ts`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Set these to the local API URL and anon key for local dev.
- `next.config.ts` uses the same URL for the images remote pattern (fallback `http://127.0.0.1:54921`).

So locally, both point at `http://127.0.0.1:54921` and the keys from `supabase status`.

---

## 6. Database schema and seed

- **Schema**: Applied via **migrations** in `supabase/migrations/` (e.g. `20250222000000_create_base_schema.sql`). The app uses schema `base` (`DATABASE_SCHEMA=base`).
- **Seed**: `supabase/seed.sql` runs automatically on `pnpm supabase db reset` because of `sql_paths` in `config.toml`.

---

## 7. E2E / Playwright

If you add E2E tests that use Supabase, create a client with `process.env.SUPABASE_URL` and `process.env.SUPABASE_SERVICE_ROLE_KEY` (or anon key as appropriate). For local E2E, set those to the same local API URL and key so tests run against the same local Docker Supabase.

---

## 8. Optional: remote Supabase secrets

When using a **remote** Supabase project, secrets (e.g. `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_*`) can be managed via your usual secret store (e.g. Google Secret Manager, env in CI). That’s separate from the local Docker setup; locally you use `.env` and keys from `pnpm supabase status`.

---

## Summary

| Aspect            | Implementation |
|-------------------|----------------|
| **Runtime**       | Supabase CLI runs all services in Docker via `supabase start`. |
| **Config**        | `supabase/config.toml` (ports **54921** API, **54922** Postgres, **54923** Studio, **54924** Inbucket, auth, seed path). |
| **Scripts**       | Root: `db:start`, `db:stop`, `db:reset`, `db:restart`, `db:pull`. |
| **Backend**       | `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` (port **54922**), `DATABASE_SCHEMA=base`; TypeORM migrations from `apps/back`. |
| **Frontend**      | `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` (see `apps/front/src/lib/client.ts`). |
| **Keys**          | From `pnpm supabase status` after `pnpm db:start`. |
| **Seeding**       | `seed.sql` applied on `db reset`; schema from migrations. |

So **local Docker Supabase** in this project means: install Supabase CLI, run `pnpm db:start`, copy the API URL and anon/service_role keys into `.env`, and use the same URL/keys in backend and frontend. No separate Docker or Compose files are required; the CLI handles the Docker part.
