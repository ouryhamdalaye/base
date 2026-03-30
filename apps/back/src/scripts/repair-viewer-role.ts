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
      FROM "${schema}"."user" u
      WHERE NOT EXISTS (
        SELECT 1
        FROM "${schema}"."user_roles" ur
        WHERE ur."userId" = u."id"
      )
    `,
    );
    const missingBefore = Number(before[0]?.missing_count ?? '0');

    const roleRow = await dataSource.query<Array<{ id: string }>>(
      `SELECT "id" FROM "${schema}"."roles" WHERE "code" = 'viewer' LIMIT 1`,
    );
    const viewerRoleId = roleRow[0]?.id;
    if (!viewerRoleId) {
      throw new Error(`Role "viewer" not found in schema "${schema}"`);
    }

    const inserted = await dataSource.query<Array<{ userId: string }>>(
      `
      INSERT INTO "${schema}"."user_roles" ("userId", "roleId")
      SELECT u."id", $1
      FROM "${schema}"."user" u
      WHERE NOT EXISTS (
        SELECT 1
        FROM "${schema}"."user_roles" ur
        WHERE ur."userId" = u."id"
      )
      ON CONFLICT ("userId", "roleId") DO NOTHING
      RETURNING "userId"
    `,
      [viewerRoleId],
    );

    const after = await dataSource.query<Array<{ missing_count: string }>>(
      `
      SELECT COUNT(*)::text AS missing_count
      FROM "${schema}"."user" u
      WHERE NOT EXISTS (
        SELECT 1
        FROM "${schema}"."user_roles" ur
        WHERE ur."userId" = u."id"
      )
    `,
    );
    const missingAfter = Number(after[0]?.missing_count ?? '0');

    console.log(
      JSON.stringify(
        {
          ok: true,
          schema,
          missingBefore,
          inserted: inserted.length,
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
