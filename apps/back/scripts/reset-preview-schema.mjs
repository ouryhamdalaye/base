/**
 * Resets a Postgres schema (DROP + CREATE). Used in CI for preview (base_prv).
 * Requires: DATABASE_URL, DATABASE_SCHEMA.
 */
import { Client } from 'pg';

const url = process.env.DATABASE_URL;
const schema = process.env.DATABASE_SCHEMA;

if (!url || !schema) {
  console.error('Missing DATABASE_URL or DATABASE_SCHEMA');
  process.exit(1);
}

const client = new Client({ connectionString: url });

async function main() {
  await client.connect();
  await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await client.query(`CREATE SCHEMA "${schema}"`);
  console.log(`Schema "${schema}" reset.`);
}

main()
  .then(() => client.end())
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
