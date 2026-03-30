import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';

import { AdminPermissionsService } from './admin-permissions.service';
import { ToggleRoleStateDto } from './dto/toggle-role-state.dto';
import { ToggleUserRoleResponseDto } from './dto/toggle-user-role-response.dto';
import { UserPermissionsMatrixResponseDto } from './dto/user-permissions-matrix-response.dto';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard';

@Controller('admin')
@UseGuards(SessionAuthGuard, RbacGuard)
@RequirePermissions({ code: 'admin.update', scope: 'all' })
export class AdminPermissionsController {
  constructor(
    private readonly adminPermissionsService: AdminPermissionsService,
  ) {}

  @Get('permissions/matrix')
  async getMatrix(): Promise<UserPermissionsMatrixResponseDto> {
    return this.adminPermissionsService.getUserPermissionsMatrix();
  }

  @Patch('users/:userId/roles/:roleCode')
  async toggleRole(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('roleCode') roleCode: string,
    @Body() body: ToggleRoleStateDto,
  ): Promise<ToggleUserRoleResponseDto> {
    return this.adminPermissionsService.toggleUserRole({
      userId,
      roleCode,
      enabled: body.enabled,
    });
  }
}
