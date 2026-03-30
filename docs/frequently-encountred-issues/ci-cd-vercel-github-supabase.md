# CI/CD, Vercel, GitHub, Supabase - Troubleshooting

This document captures the issues encountered during setup and how to fix them from both CLI and dashboards.

## 1) pnpm filter fails: `No package found with name '@base/front'`

### Symptom
- `No package found with name '@base/front' in workspace`

### Cause
- Workspace package names are `front` and `back`, not `@base/front` and `@base/back`.

### Fix
- Use:
  - `--filter=front...`
  - `--filter=back...`

### Verify (CLI)
```bash
pnpm --filter=front... --filter=back... list --depth -1
```

## 2) ESLint flat config conflict: `Cannot redefine plugin "import"`

### Symptom
- `ConfigError: Key "plugins": Cannot redefine plugin "import"`

### Cause
- Next.js config was extending a base config that already declared `import`, then Next config declared it again.

### Fix
- In shared eslint config for Next, use a slim base (`base-for-next`) instead of full base.

### Verify (CLI)
```bash
pnpm --filter front typecheck
```

## 3) Husky pre-commit fails: `lint-staged could not find any valid configuration`

### Symptom
- Pre-commit fails before typecheck.

### Cause
- No `lint-staged` config found.

### Fix
- Add `.lintstagedrc` at root (for root execution) and optionally per-package `.lintstagedrc`.

### Verify (CLI)
```bash
pnpm lint-staged
```

## 4) Migration run fails with `URI malformed`

See dedicated details in `typorm.md`.

### Quick fix
- URL-encode DB password.

### Verify (CLI)
```bash
node -e "new URL(process.argv[1]); console.log('DATABASE_URL OK')" "postgresql://..."
```

## 5) Migration run fails with `ENETUNREACH` (IPv6)

### Symptom
- Error against IPv6 address from `db.<project-ref>.supabase.co`.

### Cause
- CI runner cannot reach IPv6 target.

### Fix
- Use Supabase pooler URI (prefer transaction/session pooler with IPv4 reachability).

### Dashboard path
- Supabase: `Connect > Connection string > URI > Method`

### Verify (CLI)
```bash
nslookup <db-host>
```

## 6) Preview: migrations don't run on pull request

### Symptom
- Deploy Preview workflow runs on PR to `develop`, but the **Migrate** job is skipped or migrations don't run (schema `base_prv` stays empty or outdated).

### Causes and fixes

| Cause | Fix |
|-------|-----|
| **DATABASE_URL missing in GitHub** | Add secret **DATABASE_URL** (Supabase connection string for the dev project) in **Settings → Environments → preview → Environment secrets**. The migrate job needs it for reset + run migrations. |
| **Job uses "preview" environment** | The deploy job now has `environment: preview` so it runs in that context. Ensure the **preview** environment exists and has no **required reviewers** that block the run (or approve the deployment). |
| **PR has label "No Preview"** | Remove the label from the PR so the deploy job runs. |
| **Workflow not triggered** | The workflow only runs when the PR touches `apps/front/**`, `apps/back/**`, `packages/**`, or `.github/**`. If the PR only touches e.g. `docs/`, the workflow won't run. Push a change under one of those paths or open a PR that includes them. |
| **Test job fails** | Migrate runs only after **test** succeeds. Fix lint/typecheck/tests so the test job passes. |
| **Reset or migrate step fails** | Check the workflow run logs for the **Migrate** job: "Validate DB URL secret", "Reset schema (preview only)", "Run migrations". Fix DB permissions (role must be able to DROP/CREATE schema `base_prv` and run migrations). |
| **Migrate job fails with no logs** | The job may not be starting or may be blocked. (1) Ensure the **preview** environment exists and has **no required reviewers** (or approve the deployment when prompted). (2) Ensure **DATABASE_URL** is set in **Settings → Environments → preview → Environment secrets** (the first step "Migrate job started" will error with a clear message if it is missing). (3) If the job never appears, check that **Test** passed and that **skip_migrations** is false. |

### Verify
- Open a PR to `develop` that touches `apps/back` (e.g. a migration file).
- In the Actions tab, open the "Deploy Preview" run and confirm the **Migrate** job runs and that "Run migrations" step succeeds.

## 7) Migration fails with `Tenant or user not found`

### Cause
- Pooler user format incorrect.

### Fix
- Use `<user>.<project-ref>` as username in pooler URI.
- Keep `sslmode=require`.

## 8) Migration fails: `permission denied for schema base_dev`

### Symptom
- `CREATE TABLE` may pass but `DROP TABLE` fails.

### Cause
- Role had `CREATE` but not `USAGE` on schema.

### Fix (Dashboard SQL Editor)
```sql
GRANT USAGE ON SCHEMA base_dev TO role_base_app;
GRANT USAGE ON SCHEMA base_dev TO base_user;
GRANT CREATE ON SCHEMA base_dev TO role_base_app;
GRANT CREATE ON SCHEMA base_dev TO base_user;
```

### Verify (CLI)
```powershell
docker run --rm postgres:16 psql "$DB_URL" -c "select current_user, has_schema_privilege(current_user, 'base_dev', 'USAGE'), has_schema_privilege(current_user, 'base_dev', 'CREATE');"
```

## 9) Vercel build fails: unknown option `--build-env`

### Symptom
- `Error: unknown or unexpected option: --build-env`

### Cause
- CLI version does not accept `--build-env` in `vercel build`.

### Fix
- Pass build variables via step environment (`env:`), not CLI flags.

## 10) Vercel prebuilt mismatch: preview vs production

### Symptom
- `prebuilt output ... built with target "preview" but deploy uses production`

### Cause
- `vercel build` and `vercel deploy --prebuilt` used different targets.

### Fix
- If deploy is production, build with `vercel build --prod`.

## 11) Domain alias fails: `Invalid domain name: https://...`

### Symptom
- Alias command rejects domain with protocol.

### Cause
- `vercel alias set` expects domain only (no scheme).

### Fix
- Store `FRONT_DOMAIN` / `BACK_DOMAIN` without `http://` or `https://`.
- Keep `FRONT_URL` / `BACK_URL` with scheme.

### Dashboard path
- GitHub: `Settings > Environments > <env> > Variables`

## 12) Front deploy fails with npm workspace protocol

### Symptom
- `npm error Unsupported URL Type "workspace:": workspace:*`

### Cause
- Vercel ran `npm install` in a workspace-monorepo context.

### Fix
- Ensure front deploy is run with monorepo-aware context:
  - use project `rootDirectory=apps/front` in Vercel project settings
  - run deployment from repo root in CI flow

### Verify (CLI)
```bash
pnpm dlx vercel project inspect base-front
```

## 13) Vercel rejects `.npmrc` `use-node-version`

### Symptom
- `Detected unsupported "use-node-version" in your ".npmrc"`

### Cause
- Vercel does not support that npmrc setting.

### Fix
- Remove `use-node-version` from `.npmrc`.
- Keep Node version in `package.json > engines.node`.

## 14) Back routes return `404` everywhere (`/health`, `/api/auth/...`)

### Symptom
- API domain responds `404 Not Found` for every route.
- Vercel project shows `Functions invocations: 0`.

### Cause
- Back project deployed as static output instead of serverless function runtime.
- In monorepo mode, `Root Directory` / function path mismatch can make Vercel ignore API handler.

### Fix (stable)
- Use root-level `vercel.json` with root `api/index.ts` function entry.
- Keep back handler in `apps/back/api/index.ts`, re-exported by root `api/index.ts`.
- Deploy back from source (`vercel deploy`), not fragile prebuilt bundle.
- Vercel back project settings:
  - `Root Directory`: repo root (`./` if project already points to `base`)
  - `Framework Preset`: `Other`
  - `Output Directory`: empty

### Verify
- `https://api-<env-domain>/health` returns non-404.
- Vercel deployment shows function invocations > 0.

## 15) Runtime crash: `Cannot find module '@nestjs/core'` / `express`

### Symptom
- Function crashes at runtime with module-not-found errors.

### Cause
- Function bundle built in wrong context (monorepo resolution mismatch), or missing runtime dependency.

### Fix
- Ensure back deploy is source-based from repo root (not ad-hoc prebuilt packaging).
- Add missing runtime dependency when required (`express` in back dependencies for serverless bridge).

### Verify
- `/health` responds without function crash.

## 16) Better Auth runtime CJS/ESM crash (`ERR_REQUIRE_ESM`)

### Symptom
- `require() of ES Module ... better-auth ... not supported`

### Cause
- Wrapper/module path mixing CommonJS require with Better Auth ESM runtime.

### Fix
- Mount Better Auth directly in app setup with dynamic import of `better-auth/node`.
- Build auth instance lazily via async `getAuth()` and dynamic imports for `better-auth` and `better-auth/api`.
- Keep Jest compatibility with `require(...)` fallback only in test runtime.

### Verify
- Auth endpoints (`/auth/*` or `/api/auth/*`) no longer crash function.

## 17) Better Auth endpoints return `404` (`Cannot POST /auth/sign-up/email`)

### Symptom
- Front signup fails with `Cannot POST /auth/sign-up/email` (404).

### Cause
- Auth bridge mounted only on `/api/auth`, while client sends `/auth`.

### Fix
- Mount auth bridge on both:
  - `/api/auth`
  - `/auth`

### Verify
- Signup and signin requests return auth responses, not 404.

## 18) CORS blocked with apparently correct origin

### Symptom
- Back log: `CORS blocked origin: https://dev.example.com`

### Cause
- `FRONT_URL` environment variable malformed (quotes, spaces, newline splits, raw `https` token, missing protocol).

### Fix
- Normalize and validate origin values in code.
- Ignore invalid tokens (`http`, `https`, `http:`, `https:`).
- In env, keep clean value:
  - single: `https://dev.example.com`
  - multi: `https://dev.example.com,https://app.example.com`

### Verify
- Back boot log shows valid origins (never `https://https`).
- No CORS blocked warning for front domain.

## 19) Verify/reset email links generated as `https://https/...`

### Symptom
- User receives malformed links like `https://https/api/auth/reset-password/...`

### Cause
- Invalid `BETTER_AUTH_URL`/`BACK_URL` normalization accepted `https` as hostname.

### Fix
- Harden URL normalization:
  - reject `http`/`https` hostnames
  - fallback order for auth base URL:
    1. `BETTER_AUTH_URL` (if valid)
    2. `BACK_URL` (if valid)
    3. local fallback

### Verify
- Boot log `[Auth][back] baseURL ... resolved: ...` is a real domain.
- Reset/verify links are valid URLs.

## 20) Better Auth DB error: `relation "user" does not exist` (wrong schema)

### Symptom
- Better Auth throws `42P01 relation "user" does not exist`; tables exist in `base_prv` (or `base_dev`).

### Fix (Preview): dedicated DB user
- Use a dedicated Supabase user `base_user_prv` for Preview, with default `search_path = base_prv, public`. See `docs/postgres_queries/role_management.md` (section Preview user).
- Set **DATABASE_URL** in Vercel (Back, Preview) to the connection string for `base_user_prv`.

### Verify
- Signup/signin succeed; no relation "user" errors.

## 21) Better Auth: `permission denied for table user` (Preview)

### Symptom
- After fixing the schema (relation "user" does not exist), Better Auth throws **permission denied for table user**.

### Cause
- The app user (**base_user_prv**) finds the table (search_path OK) but has no **SELECT/INSERT/UPDATE/DELETE** on it. Often the grants were run **before** the tables existed (migrations create them later), so `GRANT ... ON ALL TABLES` applied to zero tables.

### Fix
- In **Supabase SQL Editor** (as schema owner or superuser), re-run grants on **existing** tables and sequences, and set default privileges for future ones:

```sql
-- Droits sur toutes les tables existantes dans base_prv
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA base_prv TO role_base_prv;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA base_prv TO base_user_prv;

-- Séquences (IDs, etc.)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA base_prv TO role_base_prv;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA base_prv TO base_user_prv;

-- Tables créées plus tard par les migrations
ALTER DEFAULT PRIVILEGES IN SCHEMA base_prv GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO role_base_prv;
ALTER DEFAULT PRIVILEGES IN SCHEMA base_prv GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO base_user_prv;
ALTER DEFAULT PRIVILEGES IN SCHEMA base_prv GRANT USAGE, SELECT ON SEQUENCES TO role_base_prv;
ALTER DEFAULT PRIVILEGES IN SCHEMA base_prv GRANT USAGE, SELECT ON SEQUENCES TO base_user_prv;
```

### Verify
- Redeploy or retry login/signup; the "permission denied for table user" error should be gone.

