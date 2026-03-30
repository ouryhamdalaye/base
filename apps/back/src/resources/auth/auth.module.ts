import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthDebugController } from './auth-debug.controller';
import { PermissionEntity } from './entities/permission.entity';
import { RolePermissionEntity } from './entities/role-permission.entity';
import { RoleEntity } from './entities/role.entity';
import { UserRoleEntity } from './entities/user-role.entity';
import { AdminGuard } from './guards/admin.guard';
import { RbacGuard } from './guards/rbac.guard';
import { SessionAuthGuard } from './guards/session-auth.guard';
import { MeController } from './me.controller';
import { PermissionHealthController } from './permission-health.controller';
import { RbacSnapshotService } from './services/rbac-snapshot.service';
import { SessionAuthService } from './services/session-auth.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PermissionEntity,
      RoleEntity,
      RolePermissionEntity,
      UserRoleEntity,
    ]),
  ],
  providers: [
    SessionAuthService,
    RbacSnapshotService,
    SessionAuthGuard,
    AdminGuard,
    RbacGuard,
  ],
  controllers: [MeController, PermissionHealthController, AuthDebugController],
  exports: [
    SessionAuthService,
    RbacSnapshotService,
    SessionAuthGuard,
    AdminGuard,
    RbacGuard,
  ],
})
export class AuthModule {}
