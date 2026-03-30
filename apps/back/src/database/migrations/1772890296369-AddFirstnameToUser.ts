import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFirstnameToUser1772890296369 implements MigrationInterface {
  name = 'AddFirstnameToUser1772890296369';

  private getSchema(queryRunner: QueryRunner): string {
    const schema = (queryRunner.connection.options as { schema?: string })
      .schema;
    return schema ?? 'base';
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    await queryRunner.query(`
      ALTER TABLE "${s}"."user"
      ADD COLUMN IF NOT EXISTS "firstname" text
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    await queryRunner.query(`
      ALTER TABLE "${s}"."user"
      DROP COLUMN IF EXISTS "firstname"
    `);
  }
}
