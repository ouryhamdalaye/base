import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';

import { AdminUserRolesService } from './admin-user-roles.service';
import type {
  UserListItemDto,
  UserRolesResponseDto,
} from './dto/user-roles-response.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard';
import { RbacSnapshotService } from '../auth/services/rbac-snapshot.service';

@Controller('admin/users')
@UseGuards(SessionAuthGuard, RbacGuard)
@RequirePermissions({ code: 'admin.update', scope: 'all' })
export class AdminUserRolesController {
  constructor(
    private readonly adminUserRolesService: AdminUserRolesService,
    private readonly rbacSnapshotService: RbacSnapshotService,
  ) {}

  @Get()
  async list(): Promise<{ users: UserListItemDto[] }> {
    return this.adminUserRolesService.listUsers();
  }

  @Get(':id/roles')
  async getRoles(@Param('id') userId: string): Promise<UserRolesResponseDto> {
    return this.adminUserRolesService.getRolesForUser(userId);
  }

  @Post(':id/roles')
  async addRole(
    @Param('id') userId: string,
    @Body() body: unknown,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<UserRolesResponseDto> {
    if (!user?.id) {
      throw new Error('User context missing');
    }
    const { payload } = await this.rbacSnapshotService.getOrIssueSnapshot(
      user.id,
    );
    return this.adminUserRolesService.addRole(userId, body, payload);
  }

  @Delete(':id/roles/:roleId')
  async removeRole(
    @Param('id') userId: string,
    @Param('roleId') roleId: string,
    @CurrentUser() user: AuthenticatedUser | null,
  ): Promise<UserRolesResponseDto> {
    if (!user?.id) {
      throw new Error('User context missing');
    }
    const { payload } = await this.rbacSnapshotService.getOrIssueSnapshot(
      user.id,
    );
    return this.adminUserRolesService.removeRole(userId, roleId, payload);
  }
}
