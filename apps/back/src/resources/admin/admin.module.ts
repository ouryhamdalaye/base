import { Module } from '@nestjs/common';

import { AdminPermissionCatalogController } from './admin-permission-catalog.controller';
import { AdminPermissionCatalogService } from './admin-permission-catalog.service';
import { AdminPermissionsController } from './admin-permissions.controller';
import { AdminPermissionsService } from './admin-permissions.service';
import { AdminRolePermissionsService } from './admin-role-permissions.service';
import { AdminRolesController } from './admin-roles.controller';
import { AdminRolesService } from './admin-roles.service';
import { AdminUserRolesController } from './admin-user-roles.controller';
import { AdminUserRolesService } from './admin-user-roles.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [
    AdminPermissionCatalogController,
    AdminPermissionsController,
    AdminRolesController,
    AdminUserRolesController,
  ],
  providers: [
    AdminPermissionCatalogService,
    AdminPermissionsService,
    AdminRolePermissionsService,
    AdminRolesService,
    AdminUserRolesService,
  ],
})
export class AdminModule {}
