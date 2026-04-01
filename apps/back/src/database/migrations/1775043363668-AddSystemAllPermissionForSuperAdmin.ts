import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSystemAllPermissionForSuperAdmin1775043363668
  implements MigrationInterface
{
  name = 'AddSystemAllPermissionForSuperAdmin1775043363668';

  private getSchema(queryRunner: QueryRunner): string {
    const schema = (queryRunner.connection.options as { schema?: string })
      .schema;
    return schema ?? 'base';
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    const code = 'system.all';

    await queryRunner.query(
      `
      INSERT INTO "${s}"."permissions" ("code", "label", "module", "action")
      VALUES ($1, 'System-wide access', 'system', 'all')
      ON CONFLICT ("code") DO UPDATE
      SET "label" = EXCLUDED."label",
          "module" = EXCLUDED."module",
          "action" = EXCLUDED."action",
          "updatedAt" = now()
    `,
      [code],
    );

    await queryRunner.query(
      `
      INSERT INTO "${s}"."role_permissions" ("roleId", "permissionId", "scope")
      SELECT r."id", p."id", 'all'
      FROM "${s}"."roles" r
      JOIN "${s}"."permissions" p ON p."code" = $1
      WHERE r."code" = 'super_admin'
      ON CONFLICT ("roleId", "permissionId")
      DO UPDATE SET "scope" = EXCLUDED."scope", "updatedAt" = now()
    `,
      [code],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    const code = 'system.all';

    await queryRunner.query(
      `
      DELETE FROM "${s}"."role_permissions"
      WHERE "permissionId" IN (
        SELECT "id" FROM "${s}"."permissions" WHERE "code" = $1
      )
    `,
      [code],
    );

    await queryRunner.query(
      `DELETE FROM "${s}"."permissions" WHERE "code" = $1`,
      [code],
    );
  }
}
