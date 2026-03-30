import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddIsSystemToPermissions1773221383634 implements MigrationInterface {
  name = 'AddIsSystemToPermissions1773221383634';

  private getSchema(queryRunner: QueryRunner): string {
    const schema = (queryRunner.connection.options as { schema?: string })
      .schema;
    return schema ?? 'base';
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);

    await queryRunner.query(`
      ALTER TABLE "${s}"."permissions"
      ADD COLUMN IF NOT EXISTS "isSystem" boolean
    `);

    await queryRunner.query(`
      UPDATE "${s}"."permissions"
      SET "isSystem" = true
      WHERE "isSystem" IS NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "${s}"."permissions"
      ALTER COLUMN "isSystem" SET NOT NULL,
      ALTER COLUMN "isSystem" SET DEFAULT true
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    await queryRunner.query(`
      ALTER TABLE "${s}"."permissions"
      DROP COLUMN IF EXISTS "isSystem"
    `);
  }
}
