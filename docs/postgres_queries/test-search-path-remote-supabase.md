# Vérifier search_path sur la base remote (Supabase)

Objectif : comprendre pourquoi Better Auth renvoie `relation "user" does not exist` en vérifiant tous les réglages search_path sur la base Supabase (Preview).

Tu peux tout faire depuis **Supabase SQL Editor** (connexion projet = rôle privilégié) puis un **test en tant que l’utilisateur de l’app** avec l’URL Preview.

---

## 1. Vérifications dans Supabase SQL Editor

Colle et exécute ces blocs un par un (ou groupe par groupe). L’éditeur est connecté avec un rôle type `postgres` / propriétaire du projet.

### 1.1 Le schéma et la table `user` existent

```sql
-- Schéma base_prv présent
SELECT nspname FROM pg_namespace WHERE nspname = 'base_prv';
-> exists

-- Table "user" dans base_prv
SELECT schemaname, tablename
FROM pg_tables
WHERE schemaname = 'base_prv' AND tablename = 'user';
-> exists

-- Propriétaire du schéma
SELECT n.nspname AS schema_name, r.rolname AS owner
FROM pg_namespace n
JOIN pg_roles r ON n.nspowner = r.oid
WHERE n.nspname = 'base_prv';
```
-> base_user_prv is the owner

À noter : `owner` du schéma (souvent `postgres` ou `base_user_prv`).

### 1.2 Rôles et search_path (rolconfig)

```sql
-- search_path configuré sur les rôles qui nous intéressent
SELECT rolname, rolcanlogin AS can_login, rolconfig
FROM pg_roles
WHERE rolname IN ('base_user_prv', 'role_base_prv', 'postgres', 'authenticator')
ORDER BY rolname;
```
-> result
[
  {
    "rolname": "authenticator",
    "can_login": true,
    "rolconfig": [
      "session_preload_libraries=safeupdate",
      "statement_timeout=8s",
      "lock_timeout=8s"
    ]
  },
  {
    "rolname": "base_user_prv",
    "can_login": true,
    "rolconfig": [
      "search_path=base_prv, public"
    ]
  },
  {
    "rolname": "postgres",
    "can_login": true,
    "rolconfig": [
      "search_path=\"\\$user\", public, extensions"
    ]
  },
  {
    "rolname": "role_base_prv",
    "can_login": true,
    "rolconfig": [
      "search_path=base_prv, public"
    ]
  }
]

À noter : pour **base_user_prv**, on attend `rolconfig` du type `{search_path=base_prv,public}`. Si `rolconfig` est NULL, le user n’a pas de search_path par défaut → risque de retomber sur `public`.

### 1.3 Droits sur le schéma et la table

```sql
-- Qui a USAGE sur le schéma base_prv (object_type = 'SCHEMA' → object_name = nom du schéma)
SELECT grantee, privilege_type
FROM information_schema.usage_privileges
WHERE object_type = 'SCHEMA' AND object_name = 'base_prv';

-- Qui a des droits sur la table "user" (schéma base_prv)
SELECT grantee, privilege_type
FROM information_schema.table_privileges
WHERE table_schema = 'base_prv' AND table_name = 'user';
```

Si la première requête **ne retourne aucune ligne**, le schéma n’a pas de `GRANT USAGE` explicite (le propriétaire a les droits implicites mais ça ne suffit pas dans tous les cas, ex. pooler). À exécuter **en tant que propriétaire du schéma ou superuser** :

```sql
GRANT USAGE ON SCHEMA base_prv TO base_user_prv;
GRANT USAGE ON SCHEMA base_prv TO role_base_prv;
```

Puis relancer la requête sur `usage_privileges` : tu dois voir au moins `base_user_prv` et/ou `role_base_prv` avec `USAGE`.

Vérifier aussi que **base_user_prv** (ou son rôle) a SELECT/INSERT/UPDATE/DELETE sur `base_prv."user"` (deuxième requête).

### 1.4 Résumé “ce que voit” chaque schéma

```sql
-- Tables nommées "user" par schéma (éviter les doublons / confusion)
SELECT table_schema, table_name
FROM information_schema.tables
WHERE table_name = 'user'
ORDER BY table_schema;
```

En Preview on veut exactement une table `base_prv."user"`, pas de `public."user"` utilisée par erreur.

---

## 2. Test en tant que l’utilisateur de l’app (base_user_prv)

L’app utilise **DATABASE_URL** avec l’utilisateur **base_user_prv**. Il faut reproduire une connexion avec ce user et vérifier `search_path` + `SELECT ... FROM "user"`.

### Option A : Supabase “Run as user” (si disponible)

Si ton projet Supabase permet de “run query as another user”, connecte-toi en **base_user_prv** et exécute :

```sql
SHOW search_path;
SELECT current_schema();
SELECT * FROM base_prv."user" LIMIT 1;
SELECT * FROM "user" LIMIT 1;
```

- Si `SHOW search_path` donne `base_prv, public` et que `SELECT * FROM "user"` retourne des lignes → le problème vient d’ailleurs (pooler, autre user dans l’URL, etc.).
- Si `SHOW search_path` donne `public` (ou autre) ou si `SELECT * FROM "user"` échoue avec `relation "user" does not exist` → le user n’a pas le bon search_path au moment de la connexion (pooler qui écrase ou user sans `ALTER USER ... SET search_path`).

### Option B : psql avec l’URL Preview (recommandé)

Utilise la **même URL** que Vercel Preview (Back) : user = **base_user_prv**, même host/port/db que d’habitude (Session pooler ou Direct selon ce que tu mets dans DATABASE_URL).

**Avec Docker** (comme dans les autres docs) :

```powershell
$env:DB_URL = "postgresql://base_user_prv:PASSWORD@aws-0-XX.pooler.supabase.com:6543/postgres"
docker run --rm postgres:16 psql $env:DB_URL -c "SHOW search_path;" -c "SELECT current_user, current_schema();" -c "SELECT id, email FROM \"user\" LIMIT 1;"
```

**Sans Docker** (psql installé en local) :

```powershell
$env:DB_URL = "postgresql://base_user_prv:PASSWORD@aws-0-XX.pooler.supabase.com:6543/postgres"
psql $env:DB_URL -c "SHOW search_path;" -c "SELECT current_user, current_schema();" -c "SELECT id, email FROM \"user\" LIMIT 1;"
```

À noter :  
- Si tu utilises le **pooler**, utilise bien l’host/port du pooler (souvent 6543) dans la commande.  
- Si **SHOW search_path** affiche `base_prv, public` et **SELECT ... FROM "user"** fonctionne → la config user est bonne ; le problème peut être un **autre DATABASE_URL** en Preview (user différent) ou le pooler qui réinitialise la session.  
- Si **SHOW search_path** affiche `public` ou autre chose → soit le user n’a pas `ALTER USER base_user_prv SET search_path TO base_prv, public;`, soit le pooler écrase le search_path (auquel cas il faut que le user ait quand même ce search_path par défaut).

### Option C : Script Node (même URL que l’app)

Le back expose un script qui fait exactement ces vérifications :

```powershell
cd apps/back
$env:DATABASE_URL = "postgresql://base_user_prv:PASSWORD@HOST:PORT/postgres"
node scripts/check-search-path.mjs
```

Ou avec un fichier **`.env.preview`** contenant `DATABASE_URL=...` (ne pas le commiter) :

```powershell
cd apps/back
node -r dotenv/config scripts/check-search-path.mjs dotenv_config_path=.env.preview
```

Le script affiche : `search_path`, `current_user`, `current_schema`, et le résultat de `SELECT id, email FROM "user" LIMIT 1` (ou une erreur si la relation n’existe pas).

Interprétation :  
- Si le script affiche `search_path: base_prv, public` et une ligne `user row: { id: '...', email: '...' }` → la config DB est correcte pour ce user ; chercher côté Vercel (variable DATABASE_URL réellement utilisée, build/env Preview).  
- Si le script affiche `search_path: public` ou erreur `relation "user" does not exist` → le user ou le pooler n’applique pas le bon search_path ; corriger avec `ALTER USER base_user_prv SET search_path TO base_prv, public;` (section 1.2) et revérifier.

---

## 3. Checklist rapide

| Vérif | Où | Attendu |
|-------|-----|--------|
| Schéma `base_prv` existe | 1.1 | 1 ligne |
| Table `base_prv."user"` existe | 1.1 | 1 ligne |
| `base_user_prv` a `rolconfig` avec search_path | 1.2 | search_path=base_prv,public |
| Droits sur `base_prv` et `base_prv."user"` | 1.3 | base_user_prv (ou son rôle) a USAGE + SELECT/INSERT/UPDATE/DELETE |
| Connexion en base_user_prv : SHOW search_path | 2.B ou 2.C | base_prv, public |
| Connexion en base_user_prv : SELECT FROM "user" | 2.B ou 2.C | au moins 0 ou 1 ligne, pas d’erreur “relation does not exist” |

Si tout est vert côté DB mais l’app continue à dire `relation "user" does not exist`, alors soit **DATABASE_URL** en Preview n’utilise pas **base_user_prv**, soit un autre mécanisme (ex. pooler transaction mode) réutilise une connexion avec un autre user/search_path.
