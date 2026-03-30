# CI/CD Setup (Base template)

This document describes the CI/CD model implemented for this project and aligned with first-release needs.

## 1) Environment model

The pipeline preserves:

- Supabase **dev/prod project split**
- Supabase **schema separation**
- Vercel **preview / staging / production deployments**

| Environment | Trigger | Supabase Project | Schema | Migrations | Vercel Target |
|---|---|---|---|---|---|
| Preview | PR to `develop` (path filtered) | Dev | `base_prv` | Reset schema then run all | Preview |
| Develop | Push to `develop` / manual | Dev | `base_dev` | Yes | Production + dev alias |
| Staging | Tag `v*.*.*-rc*` / manual | Prod | `base_stg` | Yes | Production + staging alias |
| Production | Tag `v*.*.*` / manual | Prod | `base` | Yes | Production + prod alias |

Schema naming convention: keep `base_` prefix for non-prod schemas.

## 2) Workflows

Implemented under `.github/workflows`:

- `ci.yml`
  - Trigger: PR and push (`develop`, `main`) with path filters.
  - Runs typecheck/tests (no deploy).

- `_reusable-deploy.yml`
  - `workflow_call` reusable deployment pipeline.
  - Inputs:
    - `environment`
    - `app_version`
    - `database_url_secret_name`
    - `database_schema`
    - `skip_migrations`
    - `front_domain`
    - `back_domain`
  - Job order:
    1. test
    2. migrate (conditional)
    3. deploy-back
    4. deploy-front
    5. summary
  - Includes concurrency guard:
    - `deploy-${environment}`

- `deploy-preview.yml`
  - Trigger: PR to `develop` with path filters.
  - Skips when PR has label `No Preview`.
  - Calls reusable deploy with:
    - `environment: preview`
    - `database_schema: base_prv`
    - `skip_migrations: false`
  - Migrate job: resets schema `base_prv` (DROP/CREATE) then runs all migrations.

- `deploy-develop.yml`
  - Trigger: push to `develop` + manual.
  - Calls reusable deploy with:
    - `environment: develop`
    - `database_schema: base_dev`

- `deploy-staging.yml`
  - Trigger: tags matching `v*.*.*-rc*` + manual.
  - Calls reusable deploy with:
    - `environment: staging`
    - `database_schema: base_stg`

- `deploy-production.yml`
  - Trigger: tags matching `v*.*.*` + manual.
  - Calls reusable deploy with:
    - `environment: production`
    - `database_schema: base`

- `rollback.yml`
  - Trigger: manual (`workflow_dispatch`).
  - Input: `develop | staging | production`.
  - Runs `vercel rollback` for back and front.

## 3) Reusable action: run migrations

File: `.github/actions/run-migrations/action.yml`

This action was cleaned to be environment-agnostic:

- fixed `required: true` syntax for inputs
- removed broken `outputs.success` reference to non-existing step
- changed env file from `.env.staging` to `.env.ci`
- simplified env file to migration essentials:
  - `APP_ENV`
  - `APP_VERSION`
  - `DATABASE_URL`
  - `DATABASE_SCHEMA`
- migration command now uses:
  - `DOTENV_CONFIG_PATH=.env.ci pnpm migration:run`

## 4) GitHub Environments and required config

Use GitHub Environments: `preview`, `develop`, `staging`, `production`.

Required per environment:

- Secret:
  - `VERCEL_TOKEN`
  - `DATABASE_URL` (or whatever is passed in `database_url_secret_name`)
- Variables:
  - `VERCEL_ORG_ID`
  - `VERCEL_BACK_PROJECT_ID`
  - `VERCEL_FRONT_PROJECT_ID`
  - `FRONT_DOMAIN`
  - `BACK_DOMAIN`
  - `FRONT_URL`
  - `BACK_URL`

Production should have protection rules enabled (required reviewers).

### Preview environment – checklist

For **Preview** (PR → `develop`), variables are split as follows.

#### GitHub Environment `preview`

**Secrets:**

| Secret | Usage |
|--------|--------|
| `VERCEL_TOKEN` | Deploy back + front on Vercel from the workflow. |
| `DATABASE_URL` | Supabase connection string (dev project) for the Migrate job (reset + run migrations on `base_prv`). |

**Variables (Settings → Environments → preview → Environment variables):**

| Variable | Obligatoire | Usage |
|----------|-------------|--------|
| `VERCEL_ORG_ID` | Oui | Vercel team/org ID. |
| `VERCEL_BACK_PROJECT_ID` | Oui | Vercel project ID du back. |
| `VERCEL_FRONT_PROJECT_ID` | Oui | Vercel project ID du front. |
| `BACK_URL` | Oui | URL de l’API en preview (ex. `https://xxx-back.vercel.app` ou alias). Utilisée pour `NEXT_PUBLIC_API_URL` au build du front. |
| `FRONT_URL` | Oui | Preview frontend URL(s), comma-separated if multiple (e.g. `https://xxx.vercel.app, https://preview.example.com`). Used for CORS and backend auth trusted origins. |
| `FRONT_DOMAIN` | Non | Optional stable alias for the frontend (e.g. `preview.example.com`). |
| `BACK_DOMAIN` | Non | Optional stable alias for the backend (e.g. `api-preview.example.com`). |

**Preview note:** The Migrate job runs for preview: it resets the `base_prv` schema (DROP/CREATE) then runs all migrations. So you need **`DATABASE_URL`** as a secret in the GitHub `preview` environment (same Supabase dev project, schema `base_prv`).

#### Vercel – projet Back (environnement Preview)

À configurer dans **Vercel → Back project → Settings → Environment variables** pour **Preview** :

| Variable | Obligatoire | Description |
|----------|-------------|-------------|
| `APP_ENV` | Oui | `preview` |
| `DATABASE_URL` | Oui | URL Supabase (projet **dev**), même que le secret GitHub (schéma choisi via `DATABASE_SCHEMA`). |
| `DATABASE_SCHEMA` | Oui | `base_prv` |
| `BACK_URL` | Oui | Même valeur que sur GitHub (URL du back en preview). |
| `FRONT_URL` | Oui | Même valeur que sur GitHub (URL du front en preview). |
| `BETTER_AUTH_URL` | Oui | En général = `BACK_URL`. |
| `BETTER_AUTH_SECRET` | Oui | Secret partagé auth (générer un secret fort). |
| `SUPABASE_URL` | Si utilisé | URL du projet Supabase dev. |
| `SUPABASE_SERVICE_ROLE_KEY` | Si utilisé | Service role key du projet dev. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (and optionally `SMTP_FROM`) | Recommended | Email delivery via SMTP (required if your auth flows send emails in that environment). |

Toute autre variable requise par `env.schema` du back doit aussi être définie pour Preview.

#### Vercel – projet Front (environnement Preview)

Dans **Vercel → Front project → Settings → Environment variables** pour **Preview** :

Le workflow injecte au **build** : `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_ENV`, `NEXT_PUBLIC_APP_VERSION`. Les suivantes doivent être définies dans Vercel (ou ont des défauts dans le code) :

| Variable | Obligatoire | Description |
|----------|-------------|-------------|
| `NEXT_PUBLIC_APP_URL` | Recommandé | URL du front en preview (ex. `https://xxx-front.vercel.app`). |
| `NEXT_PUBLIC_SUPABASE_URL` | Oui (si auth Supabase) | URL du projet Supabase **dev**. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Oui (si auth Supabase) | Anon key du projet Supabase dev. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Si login Google | Client ID OAuth Google. |
| Autres `NEXT_PUBLIC_*` | Selon l’app | Optionnel (Maps, etc.). |

#### Supabase – Preview / Dev

- **Un seul projet Supabase “dev”** pour preview et develop.
- **Schémas :**
  - **Preview:** `base_prv` — recreated on each PR (reset then all migrations).
  - **Develop:** `base_dev` — incremental migrations.
- **À récupérer dans Supabase (projet dev) :**
  - **Connection string** (with password) → secret **`DATABASE_URL`** in GitHub `preview` environment (for the Migrate job) and a variable in Vercel Back (Preview). Same URL for both; schema is enforced by `DATABASE_SCHEMA` (`base_prv` in preview).
  - **URL + anon key** → `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` dans Vercel Front (Preview).
  - **Service role key** (si utilisé par le back) → `SUPABASE_SERVICE_ROLE_KEY` dans Vercel Back (Preview).

Résumé : **GitHub** fournit les variables du workflow (Vercel, URLs) et le secret **DATABASE_URL** pour la preview (migrate) ; **Vercel** porte les variables d’exécution (DB, auth, SMTP, etc.) ; **Supabase** fournit la base (schéma `base_prv` pour preview, `base_dev` pour develop).

## 5) Branch protection rules
Note Rules created but not enforced until upgrade to github team plan

Configure in **Settings → Branches → Add branch protection rule** (or edit rule).

### `main` (release branch)

| Setting | Recommendation |
|--------|----------------|
| **Require a pull request before merging** | ✅ Enabled. **Require 1 approval** (or more for your team). |
| **Require status checks to pass** | ✅ Enable and add the **CI** workflow (e.g. `ci` or `Lint, Typecheck, Test`). |
| **Require branches to be up to date** | ✅ Recommended so merges only happen after latest CI. |
| **Do not allow bypassing the above settings** | ✅ For admins too (optional; use if you want strict compliance). |
| **Restrict who can push** | Optional: limit to release managers or automation. |
| **Allow force pushes** | ❌ Disabled. |
| **Allow deletions** | ❌ Disabled. |

Only merge via PR from `develop` (or from a release branch). Production deploys are triggered by tags, so protecting `main` avoids accidental direct pushes.

### `develop` (integration branch)

| Setting | Recommendation |
|--------|----------------|
| **Require a pull request before merging** | ✅ Enabled. **Require 1 approval** (or 0 if the team is small and CI is enough). |
| **Require status checks to pass** | ✅ Enable and add the **CI** workflow. |
| **Require branches to be up to date** | ✅ Recommended. |
| **Allow force pushes** | ❌ Disabled (or allow only for maintainers if you need to fix history rarely). |
| **Allow deletions** | ❌ Disabled. |

This keeps `develop` stable and ensures every merge (and thus deploy to develop) has passed CI.

### Optional: require linear history

On `main` (and optionally `develop`), enable **Require linear history** so every merge is a fast-forward or a merge commit from a single branch, which keeps history clear and avoids accidental merge loops.

### Summary

| Branch | PR required | Approvals | CI required | Force push |
|--------|-------------|-----------|-------------|------------|
| `main` | Yes | ≥ 1 | Yes | No |
| `develop` | Yes | ≥ 1 (or 0) | Yes | No |

Staging and production deployments are triggered by **tags** (`v*.*.*-rc*`, `v*.*.*`), not by pushing to a branch. Use **GitHub Environments** for `staging` and `production` with **Required reviewers** so that deploying to those environments still requires approval even when the workflow is triggered by a tag or manual run.

## 6) Quick reference

| Goal | Action |
|---|---|
| CI only | Open PR or push to `develop`/`main` |
| Deploy Preview | Open PR to `develop` |
| Deploy Develop | Push to `develop` |
| Deploy Staging | Push `vX.Y.Z-rcN` tag |
| Deploy Production | Push `vX.Y.Z` tag |
| Rollback | Run `rollback.yml` manually |
