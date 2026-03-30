import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Baseline migration: seeds a super_admin user for preview/develop.
 * Email: superadmin@preview.local (preview) or change in env; password must be set via reset or env.
 */
const SUPER_ADMIN_USER_ID = '00000000-0000-4000-a000-000000000001';
const SUPER_ADMIN_EMAIL = 'superadmin@preview.local';
const SUPER_ADMIN_NAME = 'Super Admin';
const SUPER_ADMIN_FIRSTNAME = 'Super';

export class SeedSuperAdminUser1773323234897 implements MigrationInterface {
  name = 'SeedSuperAdminUser1773323234897';

  private getSchema(queryRunner: QueryRunner): string {
    const schema = (queryRunner.connection.options as { schema?: string })
      .schema;
    return schema ?? 'base';
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);

    await queryRunner.query(
      `
      INSERT INTO "${s}"."user" ("id", "name", "firstname", "email", "emailVerified", "createdAt", "updatedAt")
      VALUES ($1, $2, $3, $4, true, now(), now())
      ON CONFLICT ("email") DO NOTHING
      `,
      [SUPER_ADMIN_USER_ID, SUPER_ADMIN_NAME, SUPER_ADMIN_FIRSTNAME, SUPER_ADMIN_EMAIL],
    );

    await queryRunner.query(
      `
      INSERT INTO "${s}"."user_roles" ("userId", "roleId", "createdAt", "updatedAt")
      SELECT $1::text, r."id", now(), now()
      FROM "${s}"."roles" r
      WHERE r."code" = 'super_admin'
      ON CONFLICT ("userId", "roleId") DO NOTHING
      `,
      [SUPER_ADMIN_USER_ID],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);

    await queryRunner.query(
      `DELETE FROM "${s}"."user_roles" WHERE "userId" = $1`,
      [SUPER_ADMIN_USER_ID],
    );
    await queryRunner.query(`DELETE FROM "${s}"."user" WHERE "id" = $1`, [
      SUPER_ADMIN_USER_ID,
    ]);
  }
}
