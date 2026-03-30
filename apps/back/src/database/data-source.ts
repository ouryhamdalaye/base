import { config } from 'dotenv';
import { DataSource } from 'typeorm';

config({ path: `.env.${process.env.APP_ENV ?? 'local'}` });
config({ path: '.env', override: false });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required to run TypeORM migrations');
}

const ssl =
  process.env.APP_ENV === 'production'
    ? { rejectUnauthorized: true }
    : undefined;

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  schema: process.env.DATABASE_SCHEMA ?? 'base',
  migrations: ['src/database/migrations/*.ts'],
  migrationsTableName: 'typeorm_migrations',
  ...(ssl !== undefined && { ssl }),
});
