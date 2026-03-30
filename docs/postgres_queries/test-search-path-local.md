# Test `search_path` en local (Docker Postgres)

Ce guide permet de reproduire le schéma Preview (`base_prv` + user dédié) et de vérifier que la table `user` est bien trouvée via `search_path`, comme pour Better Auth.

## 1. Démarrer Postgres en local

```powershell
docker run -d --name pg-searchpath-test -e POSTGRES_PASSWORD=postgres -p 5433:5432 postgres:16
```

Utilise le port **5433** pour ne pas conflit avec un Postgres local. Connexion : `postgresql://postgres:postgres@localhost:5433/postgres`.

---

## 2. Créer le schéma et les rôles (en tant que superuser)

Exécuter tout le bloc dans un client (psql, DBeaver, ou `docker exec`).

```sql
-- Schéma preview
CREATE SCHEMA IF NOT EXISTS base_prv;

-- Rôle de groupe (sans LOGIN)
DROP ROLE IF EXISTS role_base_prv;
CREATE ROLE role_base_prv NOLOGIN;
ALTER ROLE role_base_prv SET search_path TO base_prv, public;
GRANT USAGE ON SCHEMA base_prv TO role_base_prv;

-- Utilisateur de connexion (comme en preview)
DROP ROLE IF EXISTS base_user_prv;
CREATE USER base_user_prv WITH PASSWORD 'prv';
GRANT role_base_prv TO base_user_prv;
GRANT USAGE ON SCHEMA base_prv TO base_user_prv;
ALTER SCHEMA base_prv OWNER TO base_user_prv;
ALTER USER base_user_prv SET search_path TO base_prv, public;

-- Table "user" dans base_prv (minimal, type Better Auth)
CREATE TABLE base_prv."user" (
  "id"            text PRIMARY KEY,
  "email"         text NOT NULL,
  "emailVerified" boolean NOT NULL DEFAULT false,
  "name"          text,
  "createdAt"     timestamptz NOT NULL DEFAULT now(),
  "updatedAt"     timestamptz NOT NULL DEFAULT now()
);
INSERT INTO base_prv."user" ("id", "email", "name") VALUES ('test-1', 'test@local.dev', 'Test');
```

---

## 3. Vérifications (à lancer une par une)

Remplace `localhost:5433` si tu as utilisé un autre port.

### 3.1 search_path du user

```powershell
docker exec -it pg-searchpath-test psql -U base_user_prv -d postgres -c "SHOW search_path;"
```

**Attendu :** `base_prv, public`

### 3.2 SELECT sans préfixe de schéma (doit marcher)

```powershell
docker exec -it pg-searchpath-test psql -U base_user_prv -d postgres -c "SELECT id, email FROM \"user\";"
```

**Attendu :** une ligne `test-1 | test@local.dev`. Si tu obtiens `relation "user" does not exist`, le `search_path` n’est pas pris en compte pour cette connexion.

### 3.3 SELECT avec schéma explicite

```powershell
docker exec -it pg-searchpath-test psql -U base_user_prv -d postgres -c "SELECT id, email FROM base_prv.\"user\";"
```

**Attendu :** même résultat qu’en 3.2.

### 3.4 Connexion avec options dans l’URL (simule le pool)

Certains drivers/poolers passent `options=-c search_path=...` dans l’URL. Sous Linux/macOS :

```bash
psql "postgresql://base_user_prv:prv@localhost:5433/postgres?options=-c%20search_path%3Dbase_prv,public" -c "SHOW search_path;" -c "SELECT id FROM \"user\";"
```

Sous **PowerShell** (échapper les guillemets et le `%`) :

```powershell
$env:PGPASSWORD = "prv"; psql -h localhost -p 5433 -U base_user_prv -d postgres -v options="-c search_path=base_prv,public" -c "SHOW search_path;" -c "SELECT id FROM \"user\";"
```

Ou avec une URL (Node/pg) :

```powershell
node -e "
const { Client } = require('pg');
const url = 'postgresql://base_user_prv:prv@localhost:5433/postgres?options=' + encodeURIComponent('-c search_path=base_prv,public');
const c = new Client({ connectionString: url });
c.connect().then(() => c.query('SHOW search_path')).then(r => { console.log('search_path', r.rows[0]); return c.query('SELECT id FROM \"user\"'); }).then(r => { console.log('user', r.rows); c.end(); }).catch(e => { console.error(e); process.exit(1); });
"
```

**Attendu :** `search_path` = `base_prv, public` et une ligne retournée pour `"user"`.

### 3.5 Connexion SANS search_path (doit échouer pour "user")

Si tu te connectes avec le même user mais sans fixer le search_path (et que le défaut était `public`), la table `user` n’existe pas dans `public` :

```powershell
docker exec -it pg-searchpath-test psql -U base_user_prv -d postgres -c "SET search_path TO public;" -c "SELECT id FROM \"user\";"
```

**Attendu :** `ERROR: relation "user" does not exist` (comportement qu’on veut éviter en prod/preview).

### 3.6 Vérifier rolconfig (search_path persisté sur le user)

```powershell
docker exec -it pg-searchpath-test psql -U postgres -d postgres -c "SELECT rolname, rolconfig FROM pg_roles WHERE rolname = 'base_user_prv';"
```

**Attendu :** `{search_path=base_prv,public}` (ou équivalent).

---

## 4. Résumé

| Test | Commande / condition | Résultat attendu |
|-----|----------------------|-------------------|
| search_path du user | `SHOW search_path` en tant que `base_user_prv` | `base_prv, public` |
| SELECT "user" | `SELECT ... FROM "user"` avec ce user | 1 ligne |
| SELECT sans search_path | `SET search_path TO public` puis `SELECT ... FROM "user"` | Erreur relation "user" does not exist |
| rolconfig | `pg_roles.rolconfig` pour `base_user_prv` | search_path = base_prv, public |

Si en 3.2 tu as bien une ligne mais en preview (Supabase) Better Auth dit encore `relation "user" does not exist`, alors soit le **DATABASE_URL** Preview n’utilise pas `base_user_prv`, soit le pooler Supabase ne conserve pas le `search_path` du user (auquel cas il faut que le user ait bien `ALTER USER ... SET search_path` côté Supabase).

---

## 5. Nettoyage

```powershell
docker stop pg-searchpath-test
docker rm pg-searchpath-test
```
