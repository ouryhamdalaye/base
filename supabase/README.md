# Supabase local (Docker)

- **Start:** from repo root run `pnpm db:start` (or `pnpm supabase start`).
- **Stop:** `pnpm db:stop`
- **Reset DB:** `pnpm db:reset` (reapplies migrations + seed)
- **Pull schema from remote:** `pnpm db:pull` (pulls only `base` schema; requires `supabase link` or `--db-url`)

After `pnpm db:start`, set in `apps/back/.env`:

- `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54922/postgres`
- `DATABASE_SCHEMA=base`

Then run TypeORM migrations from `apps/back`: `pnpm migration:run`.
