/**
 * Vérifie search_path et accès à la table "user" avec la connexion DATABASE_URL.
 * Usage (base remote Preview) :
 *   DATABASE_URL="postgresql://base_user_prv:PASSWORD@...pooler.../postgres" node scripts/check-search-path.mjs
 * Ou avec .env.preview :
 *   node -r dotenv/config scripts/check-search-path.mjs dotenv_config_path=.env.preview
 */
import { Client } from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Missing DATABASE_URL');
  process.exit(1);
}

const client = new Client({ connectionString: url });

async function main() {
  await client.connect();

  const searchPath = await client.query('SHOW search_path');
  console.log('search_path:', searchPath.rows[0].search_path);

  const identity = await client.query('SELECT current_user, current_schema()');
  console.log('current_user:', identity.rows[0].current_user);
  console.log('current_schema:', identity.rows[0].current_schema);

  try {
    const userTable = await client.query('SELECT id, email FROM "user" LIMIT 1');
    console.log('SELECT FROM "user": OK, rows:', userTable.rows.length, userTable.rows[0] || '');
  } catch (e) {
    console.error('SELECT FROM "user": FAILED', e.message);
    process.exitCode = 1;
  }
}

main()
  .then(() => client.end())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
