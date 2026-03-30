import { config } from 'dotenv';

import dataSource from '../database/data-source';

config({ path: `.env.${process.env.APP_ENV ?? 'local'}` });
config({ path: '.env', override: false });

async function run(): Promise<void> {
  const schema = process.env.DATABASE_SCHEMA ?? 'base';

  await dataSource.initialize();
  try {
    const before = await dataSource.query<Array<{ missing_count: string }>>(
      `
      SELECT COUNT(*)::text AS missing_count
      FROM "${schema}"."user"
      WHERE "user_id" IS NULL
    `,
    );
    const missingBefore = Number(before[0]?.missing_count ?? '0');

    await dataSource.query(`
      CREATE SEQUENCE IF NOT EXISTS "${schema}"."user_user_id_seq"
      OWNED BY "${schema}"."user"."user_id"
    `);

    await dataSource.query(`
      ALTER TABLE "${schema}"."user"
      ALTER COLUMN "user_id" SET DEFAULT nextval('${schema}.user_user_id_seq')
    `);

    await dataSource.query(`
      UPDATE "${schema}"."user"
      SET "user_id" = nextval('${schema}.user_user_id_seq')
      WHERE "user_id" IS NULL
    `);

    await dataSource.query(`
      SELECT setval(
        '${schema}.user_user_id_seq',
        (SELECT COALESCE(MAX("user_id"), 1) FROM "${schema}"."user")
      )
    `);

    const after = await dataSource.query<Array<{ missing_count: string }>>(
      `
      SELECT COUNT(*)::text AS missing_count
      FROM "${schema}"."user"
      WHERE "user_id" IS NULL
    `,
    );
    const missingAfter = Number(after[0]?.missing_count ?? '0');

    console.log(
      JSON.stringify(
        {
          ok: true,
          schema,
          missingBefore,
          filled: missingBefore - missingAfter,
          missingAfter,
        },
        null,
        2,
      ),
    );
  } finally {
    await dataSource.destroy();
  }
}

void run().catch((error: unknown) => {
  console.error(
    JSON.stringify(
      {
        ok: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      null,
      2,
    ),
  );
  process.exitCode = 1;
});
