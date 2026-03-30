# TypeORM - Frequently encountered issues

## Migration fails with `URI malformed`

When `DATABASE_URL` contains a password with special characters (for example `%`, `@`, `#`, `:`), TypeORM can fail during migration loading with errors like:
- `Error: Unable to open file ... data-source.ts`
- `URI malformed`

Encode only the password part of the Postgres URL.

### Useful commands

```bash
node -e "console.log(encodeURIComponent(process.argv[1]))" "YourRawPasswordHere"
```

```bash
node -e "new URL(process.argv[1]); console.log('DATABASE_URL OK')" "postgresql://user:encoded_password@host:5432/db?sslmode=require"
```

## Migration fails with `ENETUNREACH` (IPv6)

When using Supabase direct connection host (`db.<project-ref>.supabase.co`), DNS may resolve to IPv6 only. In CI (GitHub runner), this can fail with:
- `connect ENETUNREACH ...`

Use Supabase **Connect > Connection string > URI > Method: Transaction pooler** (or Session pooler if needed), and keep `sslmode=require`.

## Migration fails with `Tenant or user not found`

With Supabase pooler, username format must include project ref, for example:
- `base_user.<project-ref>`

Example URL:
- `postgresql://base_user.<project-ref>:<password_encoded>@aws-1-eu-central-1.pooler.supabase.com:6543/postgres?sslmode=require`

## Migration fails with `permission denied for schema base_dev`

### Symptoms
- `CREATE TABLE` can work but `DROP TABLE` fails.
- `has_schema_privilege(current_user, 'base_dev', 'CREATE') = true`
- `has_schema_privilege(current_user, 'base_dev', 'USAGE') = false`

This means the role can create objects but cannot use/resolve objects in the schema.

### Diagnose (PowerShell + Docker)

```powershell
$DB_URL = "postgresql://..."
docker run --rm postgres:16 psql "$DB_URL" -c "select current_user, has_schema_privilege(current_user, 'base_dev', 'USAGE'), has_schema_privilege(current_user, 'base_dev', 'CREATE');"
```

```powershell
docker run --rm postgres:16 psql "$DB_URL" -c "select nspname, nspacl from pg_namespace where nspname='base_dev';"
```

### Fix (run as admin in Supabase SQL editor)

```sql
GRANT USAGE ON SCHEMA base_dev TO role_base_app;
GRANT USAGE ON SCHEMA base_dev TO base_user;
GRANT CREATE ON SCHEMA base_dev TO role_base_app;
GRANT CREATE ON SCHEMA base_dev TO base_user;
```

### Verify

```powershell
docker run --rm postgres:16 psql "$DB_URL" -c "create table base_dev._perm_test(id int);"
docker run --rm postgres:16 psql "$DB_URL" -c "drop table base_dev._perm_test;"
```

