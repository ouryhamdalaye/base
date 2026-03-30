import type { MigrationInterface, QueryRunner } from 'typeorm';

const ROLE_LEVELS: Array<{ code: string; level: number }> = [
  { code: 'super_admin', level: 10 },
  { code: 'admin', level: 9 },
  { code: 'staff', level: 8 },
  { code: 'accountant', level: 7 },
  { code: 'staff_assistant', level: 6 },
  { code: 'student', level: 1 },
  { code: 'viewer', level: 0 },
];

export class AddLevelToRoles1773241367425 implements MigrationInterface {
  name = 'AddLevelToRoles1773241367425';

  private getSchema(queryRunner: QueryRunner): string {
    const schema = (queryRunner.connection.options as { schema?: string })
      .schema;
    return schema ?? 'base';
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);

    await queryRunner.query(`
      ALTER TABLE "${s}"."roles"
      ADD COLUMN IF NOT EXISTS "level" integer
    `);

    for (const { code, level } of ROLE_LEVELS) {
      await queryRunner.query(
        `UPDATE "${s}"."roles" SET "level" = $1 WHERE "code" = $2`,
        [level, code],
      );
    }

    await queryRunner.query(`
      UPDATE "${s}"."roles" SET "level" = 0 WHERE "level" IS NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "${s}"."roles"
      ALTER COLUMN "level" SET NOT NULL,
      ALTER COLUMN "level" SET DEFAULT 0
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    await queryRunner.query(`
      ALTER TABLE "${s}"."roles"
      DROP COLUMN IF EXISTS "level"
    `);
  }
}
