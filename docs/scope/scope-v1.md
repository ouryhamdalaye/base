# Scope — Base template repo

**Role of this doc:** This repository is a **template/base** for future projects (monorepo: Next.js + NestJS + Supabase Postgres + Better Auth + RBAC). It does **not** define a product-specific “V1 scope”.

If you bootstrap a new product from this template, create a new scope document (or replace this one) with:

- actors
- functional modules
- explicit non-goals
- acceptance criteria

---

## What this template provides (functional baseline)

- **Authentication**: Better Auth (email/password + sessions)
- **RBAC**: roles + permissions + scopes, enforced in the backend, mirrored for frontend UX
- **Supabase Postgres**: Postgres hosting (Supabase used as DB host; app logic uses Postgres directly)
- **Monorepo**: `apps/front` (Next.js), `apps/back` (NestJS), `packages/*` (shared)

## What this template intentionally does not include

- Product-specific business modules (payments, LMS sync, file storage provider integration, etc.)
- Vendor-specific integrations (choose them per project)
