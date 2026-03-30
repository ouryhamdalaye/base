# Mise en place de `secrets:sync` sur un nouveau projet

Guide pas à pas pour reproduire le mécanisme de synchronisation des secrets (Google Cloud Secret Manager → fichiers `.env`) sur un autre projet.

---

## Partie 1 : Google Cloud (GCP)

### Étape 1.1 — Créer ou sélectionner un projet GCP

1. Va sur [Google Cloud Console](https://console.cloud.google.com/).
2. En haut à gauche : **Sélectionner un projet** → **Nouveau projet** (ou choisis un projet existant).
3. Donne un nom (ex. `mon-projet-dev`) et note l’**ID du projet** (ex. `mon-projet-dev-123456`). C’est lui qui sera utilisé par le script.

### Étape 1.2 — Activer l’API Secret Manager

1. Dans la console : **APIs et services** → **Bibliothèque**.
2. Recherche **Secret Manager API**.
3. Clique dessus → **Activer**.

Ou en ligne de commande (après avoir installé [Google Cloud CLI](https://cloud.google.com/sdk/docs/install)) :

```bash
gcloud services enable secretmanager.googleapis.com --project=VOTRE_PROJECT_ID
```

### Étape 1.3 — Créer les secrets

1. Menu : **Security** → **Secret Manager** (ou recherche "Secret Manager").
2. Onglet **Secrets**.
3. **+ CREATE SECRET** pour chaque variable à stocker :
   - **Name** : identifiant du secret (ex. `google-oauth-client-id-dev`). C’est ce nom que le script utilisera.
   - **Secret value** : la valeur réelle (collée ou saisie). Pas d’espaces avant/après.
   - **Region** : laisser par défaut ou choisir une région (ex. `europe-west1`).
4. Valider. Répéter pour chaque secret (API keys, mots de passe, URLs, etc.).

**Alternative en CLI** (pour créer un secret à partir d’un fichier ou d’une chaîne) :

```bash
# Valeur en ligne
echo -n "ma-valeur-secrete" | gcloud secrets create MON_SECRET_NAME --data-file=- --project=VOTRE_PROJECT_ID

# Ou créer le secret puis ajouter une version
gcloud secrets create MON_SECRET_NAME --project=VOTRE_PROJECT_ID
echo -n "ma-valeur" | gcloud secrets versions add latest --data-file=- --secret=MON_SECRET_NAME --project=VOTRE_PROJECT_ID
```

Liste les secrets créés pour ne rien oublier :

```bash
gcloud secrets list --project=VOTRE_PROJECT_ID
```

### Étape 1.4 — Authentification en local (pour exécuter le script sur ta machine)

Le script utilise le **Application Default Credentials** de GCP.

**Option A — Compte perso / équipe (recommandé pour le dev local)**  

1. Installe [gcloud CLI](https://cloud.google.com/sdk/docs/install) si ce n’est pas fait.
2. Connexion et définition du projet par défaut :

```bash
gcloud auth login
gcloud config set project VOTRE_PROJECT_ID
gcloud auth application-default login
```

Après ça, `pnpm secrets:sync` utilisera ce compte pour accéder aux secrets.

**Option B — Compte de service (CI ou autre machine)**  

1. **IAM & Admin** → **Service accounts** → **Create service account**.
2. Donne un nom (ex. `secrets-sync`), crée la clé.
3. Rôle : **Secret Manager Secret Accessor** (au minimum).
4. **Keys** → **Add key** → **Create new key** → JSON. Garde le fichier en lieu sûr.
5. Sur la machine qui exécute le script :

```bash
export GOOGLE_APPLICATION_CREDENTIALS=/chemin/vers/la-cle.json
```

Puis lance `pnpm secrets:sync` comme d’habitude.

---

## Partie 2 : Dans ton autre projet (repo)

### Étape 2.1 — Dépendances

À la racine du projet (monorepo ou projet simple) :

```bash
pnpm add -D @google-cloud/secret-manager commander @commander-js/extra-typings dotenv ts-node
```

Si tu n’as pas encore TypeScript / tsconfig à la racine, adapte (ou exécute le script avec `tsx` au lieu de `ts-node`).

### Étape 2.2 — Fichiers `.env.example`

Le script lit un **`.env.example`** par “scope” et y fusionne les secrets. Il faut donc :

- Un `.env.example` à la **racine** si tu as des variables globales.
- Un `.env.example` dans chaque app qui a ses propres variables (ex. `apps/back/.env.example`, `apps/front/.env.example`).

Contenu typique : les **noms des variables** avec des valeurs **factices** ou vides (les vraies valeurs viendront de GCP).

Exemple `apps/back/.env.example` :

```env
GOOGLE_MAPS_API_KEY=your-key-here
DATABASE_URL=postgresql://localhost:5432/dev
ALGOLIA_APP_ID=
ALGOLIA_WRITE_API_KEY=
```

Ne commite **jamais** les vrais secrets ; seul `.env.example` (et le script) est versionné.

### Étape 2.3 — Script de sync

1. Crée un dossier `scripts/` à la racine si besoin.
2. Ajoute un fichier `scripts/sync-secrets.ts` en t’inspirant de celui de Majaliss (voir plus bas).
3. Adapte :
   - **`scopes`** : les “zones” de ton projet (ex. `["root", "back", "front"]` ou `["root", "api"]`).
   - **`secrets`** : pour chaque scope, le mapping **nom de variable env** → **nom du secret dans GCP** (comme dans l’étape 1.3).
   - Les **chemins** : par exemple `scope === "root" ? "." : "apps/" + scope`.

Exemple minimal pour un projet avec un seul scope `root` :

```typescript
import { SecretManagerServiceClient } from "@google-cloud/secret-manager";
import fs from "fs";
import { Argument, Command } from "@commander-js/extra-typings";
import dotenv from "dotenv";

const scopes = ["root"] as const;
type Scopes = (typeof scopes)[number];

const program = new Command()
  .addArgument(new Argument("[scope]").choices([...scopes, "all"]).default("all"));
program.parse();

const [scope] = program.processedArgs;

const secrets: Record<Scopes, Record<string, string>> = {
  root: {
    MA_VARIABLE_1: "nom-du-secret-gcp-1",
    MA_VARIABLE_2: "nom-du-secret-gcp-2",
  },
};

const client = new SecretManagerServiceClient();

async function accessSecret(projectId: string, secretName: string) {
  try {
    const [version] = await client.accessSecretVersion({
      name: `projects/${projectId}/secrets/${secretName}/versions/latest`,
    });
    if (!version.payload?.data) throw new Error("Secret is empty");
    return version.payload.data.toString("utf8");
  } catch (err: any) {
    console.error(`⚠️  Failed to fetch secret ${secretName}:\n\t`, err?.details ?? err);
    return null;
  }
}

async function main() {
  const projectId = await client.getProjectId();
  const scopeList = scope === "all" ? [...scopes] : [scope];

  for (const s of scopeList) {
    const scopePath = s === "root" ? "." : `apps/${s}`;
    const envExampleContent = fs.readFileSync(`${scopePath}/.env.example`);
    const envValues = dotenv.parse(envExampleContent);

    console.log(`🔑 Fetching secrets for ${s}...`);
    for (const [key, secretName] of Object.entries(secrets[s])) {
      const value = await accessSecret(projectId, secretName);
      if (value) envValues[key] = value;
    }

    const envContent = Object.entries(envValues)
      .map(([k, v]) => `${k}="${v}"\n`)
      .join("");
    fs.writeFileSync(`${scopePath}/.env`, envContent);
    console.log(`✅ .env generated for ${s}`);
  }
}

main().catch((err) => {
  console.error("❌ Error syncing secrets:", err);
  process.exit(1);
});
```

Note : ici on utilise une boucle `for` avec `await` au lieu de `forEach` + async, pour que les écritures `.env` se fassent bien dans l’ordre.

### Étape 2.4 — Script npm/pnpm

Dans le `package.json` **racine** :

```json
{
  "scripts": {
    "secrets:sync": "ts-node -r tsconfig-paths/register ./scripts/sync-secrets.ts"
  }
}
```

Si tu n’as pas `tsconfig-paths` :

```bash
pnpm add -D tsconfig-paths
```

Si ton projet utilise `tsx` :

```json
"secrets:sync": "tsx ./scripts/sync-secrets.ts"
```

### Étape 2.5 — Fichier `.env` ignoré par Git

Vérifie que `.env` est bien dans `.gitignore` (à la racine et dans les apps) :

```gitignore
.env
.env.local
```

### Étape 2.6 — Vérification

1. GCP : projet sélectionné, Secret Manager activé, secrets créés, `gcloud auth application-default login` (ou `GOOGLE_APPLICATION_CREDENTIALS` en cas de compte de service).
2. Dans le repo : `pnpm install`, puis :

```bash
pnpm secrets:sync
```

3. Vérifier que les fichiers `.env` ont bien été créés/mis à jour avec les valeurs attendues (sans les commiter).

---

## Récap des étapes GCP

| Étape | Où | Action |
|-------|----|--------|
| 1 | Console GCP | Créer ou choisir un projet, noter l’ID |
| 2 | APIs & Services | Activer **Secret Manager API** |
| 3 | Secret Manager | Créer un secret par variable (nom = identifiant utilisé dans le script) |
| 4 | Terminal | `gcloud auth login` + `gcloud auth application-default login` (ou compte de service + `GOOGLE_APPLICATION_CREDENTIALS`) |

## Récap dans le repo

| Étape | Action |
|-------|--------|
| 1 | Installer `@google-cloud/secret-manager`, `commander`, `@commander-js/extra-typings`, `dotenv`, `ts-node` (et optionnellement `tsconfig-paths`) |
| 2 | Créer `.env.example` par scope (racine + chaque app) |
| 3 | Créer `scripts/sync-secrets.ts` en adaptant scopes et mapping des secrets |
| 4 | Ajouter le script `secrets:sync` dans `package.json` |
| 5 | S’assurer que `.env` est dans `.gitignore` |
| 6 | Lancer `pnpm secrets:sync` et contrôler les `.env` générés |

Une fois ça en place, tout nouveau secret à utiliser en local : le créer dans GCP (Secret Manager), l’ajouter dans l’objet `secrets` du script et dans le `.env.example` correspondant, puis relancer `pnpm secrets:sync`.
