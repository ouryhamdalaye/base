import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds user_id column to BetterAuth "user" table.
 * - id (text): remains the BetterAuth UUID, used for auth/session.
 * - user_id (integer): app-owned stable id for internal APIs and actions.
 * New rows get user_id from the sequence; existing rows are backfilled.
 */
export class AddUserIdToUser1773051226688 implements MigrationInterface {
  name = 'AddUserIdToUser1773051226688';

  private getSchema(queryRunner: QueryRunner): string {
    const schema = (queryRunner.connection.options as { schema?: string })
      .schema;
    return schema ?? 'base';
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    const seqName = `"${s}"."user_user_id_seq"`;
    const table = `"${s}"."user"`;

    await queryRunner.query(`
      ALTER TABLE ${table}
      ADD COLUMN IF NOT EXISTS "user_id" integer UNIQUE
    `);

    await queryRunner.query(`
      UPDATE ${table} u
      SET "user_id" = sub.rn
      FROM (
        SELECT "id", row_number() OVER (ORDER BY "createdAt") AS rn
        FROM ${table}
      ) sub
      WHERE u."id" = sub."id" AND u."user_id" IS NULL
    `);

    await queryRunner.query(`
      CREATE SEQUENCE IF NOT EXISTS ${seqName}
      OWNED BY ${table}."user_id"
    `);

    await queryRunner.query(`
      SELECT setval(
        '${s}.user_user_id_seq',
        (SELECT COALESCE(MAX("user_id"), 1) FROM ${table})
      )
    `);

    await queryRunner.query(`
      ALTER TABLE ${table}
      ALTER COLUMN "user_id" SET DEFAULT nextval('${s}.user_user_id_seq'),
      ALTER COLUMN "user_id" SET NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    const table = `"${s}"."user"`;

    await queryRunner.query(`
      ALTER TABLE ${table}
      DROP COLUMN IF EXISTS "user_id"
    `);

    await queryRunner.query(`
      DROP SEQUENCE IF EXISTS "${s}"."user_user_id_seq"
    `);
  }
}
