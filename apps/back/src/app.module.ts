import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule, TypeOrmModuleOptions } from '@nestjs/typeorm';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AcademicModule } from './resources/academic/academic.module';
import { AdminModule } from './resources/admin/admin.module';
import { Environment, validate } from './resources/app/env.schema';
import { AuthModule } from './resources/auth/auth.module';
import { FilesModule } from './resources/files/files.module';
import { JobsModule } from './resources/jobs/jobs.module';
import { PaymentsModule } from './resources/payments/payments.module';
import { RegistrationsModule } from './resources/registrations/registrations.module';
import { ReportsModule } from './resources/reports/reports.module';
import { UsersModule } from './resources/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${process.env.APP_ENV ?? 'local'}`, '.env'],
      validate,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (
        config: ConfigService<Environment, true>,
      ): TypeOrmModuleOptions => {
        const ssl =
          config.get('APP_ENV') === 'production'
            ? { rejectUnauthorized: true }
            : undefined;
        return {
          type: 'postgres',
          url: config.get('DATABASE_URL'),
          schema: config.get('DATABASE_SCHEMA'),
          autoLoadEntities: true,
          synchronize: false,
          ...(ssl !== undefined && { ssl }),
        };
      },
      inject: [ConfigService],
    }),
    AuthModule,
    UsersModule,
    AcademicModule,
    ReportsModule,
    RegistrationsModule,
    PaymentsModule,
    FilesModule,
    AdminModule,
    JobsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
