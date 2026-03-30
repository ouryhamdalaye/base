To get what role owns the schema :

SELECT 
    n.nspname,
    r.rolname AS owner
FROM pg_namespace n
JOIN pg_roles r 
    ON n.nspowner = r.oid
WHERE n.nspname = 'base_stg';


create a new role and assign rights for new schema
-- Créer le rôle (remplace PASSWORD par un mot de passe fort)
CREATE ROLE role_base_prv WITH LOGIN PASSWORD 'MDP';

-- search_path uniquement sur base_prv
ALTER ROLE role_base_prv SET search_path TO base_prv, public;

-- Droits sur le schéma
GRANT USAGE ON SCHEMA base_prv TO role_base_prv;

-- Droits sur les tables existantes (à refaire après chaque reset si besoin, ou utiliser DEFAULT PRIVILEGES)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA base_prv TO role_base_prv;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA base_prv TO role_base_prv;

-- Tables créées plus tard (par les migrations) : même droits automatiquement
ALTER DEFAULT PRIVILEGES IN SCHEMA base_prv
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO role_base_prv;
ALTER DEFAULT PRIVILEGES IN SCHEMA base_prv
  GRANT USAGE, SELECT ON SEQUENCES TO role_base_prv;


## Preview user (base_user_prv)

Use a **dedicated login user** for Preview so Better Auth uses `base_prv` without relying on pool options or SET ROLE. Run in **Supabase SQL Editor** as a user that can create roles and change schema ownership (e.g. `postgres` or project owner).

**1. Ensure `role_base_prv` exists as a group role (no LOGIN).**  
If you already created it with `WITH LOGIN`, switch it to a group role and create the login user instead:

```sql
-- If role_base_prv already exists with LOGIN, drop it or use a new name for the group role.
-- Example: create group role (no login)
CREATE ROLE role_base_prv NOLOGIN;
ALTER ROLE role_base_prv SET search_path TO base_prv, public;
GRANT USAGE ON SCHEMA base_prv TO role_base_prv;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA base_prv TO role_base_prv;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA base_prv TO role_base_prv;
ALTER DEFAULT PRIVILEGES IN SCHEMA base_prv GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO role_base_prv;
ALTER DEFAULT PRIVILEGES IN SCHEMA base_prv GRANT USAGE, SELECT ON SEQUENCES TO role_base_prv;
```

**2. Create the Preview login user and assign the role**

```sql
-- Replace YOUR_SECURE_PASSWORD with a strong password (or create via Dashboard → Database → Users)
CREATE USER base_user_prv WITH PASSWORD 'YOUR_SECURE_PASSWORD';
GRANT role_base_prv TO base_user_prv;

-- Droits sur la base "postgres" (celle utilisée par ta connection string)
GRANT CONNECT ON DATABASE postgres TO base_user_prv;
GRANT CREATE ON DATABASE postgres TO base_user_prv;
```

**3. Make `base_user_prv` owner of schema `base_prv`**  
(Current schema owner or superuser only.)

```sql
GRANT base_user_prv TO postgres; -- to avoid Error: Failed to run sql query: ERROR: 42501: must be able to SET ROLE "base_user_prv"
ALTER SCHEMA base_prv OWNER TO base_user_prv;
```

**4. Force search_path for this user**  
(So every connection uses `base_prv` first; no pool/SET ROLE needed.)

```sql
ALTER USER base_user_prv SET search_path TO base_prv, public;
```

**5. (Optional) Confirm**

```sql
SELECT rolname, rolconfig FROM pg_roles WHERE rolname = 'base_user_prv';
-- rolconfig should show search_path = base_prv, public
```

Then set **DATABASE_URL** in Vercel (Back, Preview environment) to the Supabase connection string using `base_user_prv` and the password (e.g. Session pooler URI with user `base_user_prv`). No code change or `DATABASE_PREVIEW_ROLE` needed for Better Auth when using this user.