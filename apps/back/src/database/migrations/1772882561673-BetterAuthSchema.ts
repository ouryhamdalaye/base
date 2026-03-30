import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Better Auth core schema (user, session, account, verification).
 * Tracked by typeorm_migrations so CI/CD only runs pending migrations.
 * When upgrading Better Auth and new schema is required, run:
 *   pnpm auth:generate
 * then add a new migration from the generated SQL in better-auth_migrations/.
 */
export class BetterAuthSchema1772882561673 implements MigrationInterface {
  name = 'BetterAuthSchema1772882561673';

  private getSchema(queryRunner: QueryRunner): string {
    const schema = (queryRunner.connection.options as { schema?: string })
      .schema;
    return schema ?? 'base';
  }

  public async up(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "${s}"."user" (
        "id" text NOT NULL PRIMARY KEY,
        "name" text NOT NULL,
        "email" text NOT NULL UNIQUE,
        "emailVerified" boolean NOT NULL,
        "image" text,
        "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
        "updatedAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "${s}"."session" (
        "id" text NOT NULL PRIMARY KEY,
        "expiresAt" timestamptz NOT NULL,
        "token" text NOT NULL UNIQUE,
        "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
        "updatedAt" timestamptz NOT NULL,
        "ipAddress" text,
        "userAgent" text,
        "userId" text NOT NULL REFERENCES "${s}"."user" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "${s}"."account" (
        "id" text NOT NULL PRIMARY KEY,
        "accountId" text NOT NULL,
        "providerId" text NOT NULL,
        "userId" text NOT NULL REFERENCES "${s}"."user" ("id") ON DELETE CASCADE,
        "accessToken" text,
        "refreshToken" text,
        "idToken" text,
        "accessTokenExpiresAt" timestamptz,
        "refreshTokenExpiresAt" timestamptz,
        "scope" text,
        "password" text,
        "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
        "updatedAt" timestamptz NOT NULL
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "${s}"."verification" (
        "id" text NOT NULL PRIMARY KEY,
        "identifier" text NOT NULL,
        "value" text NOT NULL,
        "expiresAt" timestamptz NOT NULL,
        "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
        "updatedAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
      )
    `);
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "session_userId_idx" ON "${s}"."session" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "account_userId_idx" ON "${s}"."account" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "verification_identifier_idx" ON "${s}"."verification" ("identifier")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const s = this.getSchema(queryRunner);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "${s}"."verification_identifier_idx"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "${s}"."account_userId_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "${s}"."session_userId_idx"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "${s}"."verification"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "${s}"."account"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "${s}"."session"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "${s}"."user"`);
  }
}
