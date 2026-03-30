import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { AdminRolePermissionsService } from './admin-role-permissions.service';
import { AdminRolesService } from './admin-roles.service';
import type { RoleListItemDto } from './dto/role-list-response.dto';
import type {
  RolePermissionItemDto,
  RolePermissionsListResponseDto,
} from './dto/role-permission-assignment.dto';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { RoleLevel } from '../auth/decorators/role-level.decorator';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard';

@Controller('admin/roles')
@UseGuards(SessionAuthGuard, RbacGuard)
@RequirePermissions({ code: 'admin.update', scope: 'all' })
export class AdminRolesController {
  constructor(
    private readonly adminRolesService: AdminRolesService,
    private readonly rolePermissionsService: AdminRolePermissionsService,
  ) {}

  @Get()
  async list(): Promise<{ roles: RoleListItemDto[] }> {
    const roles = await this.adminRolesService.findAll();
    return { roles };
  }

  @Get(':roleCode/permissions')
  async getRolePermissions(
    @Param('roleCode') roleCode: string,
    @Query('scope') scope?: string,
  ): Promise<RolePermissionsListResponseDto> {
    const validScope =
      scope && ['all', 'own', 'site', 'team'].includes(scope)
        ? (scope as 'all' | 'own' | 'site' | 'team')
        : undefined;
    return this.rolePermissionsService.getPermissionsForRole(
      roleCode,
      validScope,
    );
  }

  @Post(':roleCode/permissions')
  async assignRolePermission(
    @Param('roleCode') roleCode: string,
    @Body() body: unknown,
    @RoleLevel() roleLevel: number,
  ): Promise<RolePermissionItemDto> {
    return this.rolePermissionsService.assignPermission(
      roleCode,
      body,
      roleLevel,
    );
  }

  @Delete(':roleCode/permissions/:permissionCode')
  async removeRolePermission(
    @Param('roleCode') roleCode: string,
    @Param('permissionCode') permissionCode: string,
    @RoleLevel() roleLevel: number,
  ): Promise<{ removed: true }> {
    return this.rolePermissionsService.removePermission(
      roleCode,
      permissionCode,
      roleLevel,
    );
  }

  @Post()
  async create(
    @Body() body: unknown,
    @RoleLevel() roleLevel: number,
  ): Promise<RoleListItemDto> {
    return this.adminRolesService.create(body, roleLevel);
  }

  @Patch(':code')
  async update(
    @Param('code') code: string,
    @Body() body: unknown,
    @RoleLevel() roleLevel: number,
  ): Promise<RoleListItemDto> {
    return this.adminRolesService.update(code, body, roleLevel);
  }

  @Delete(':code')
  async delete(
    @Param('code') code: string,
    @RoleLevel() roleLevel: number,
  ): Promise<{ deleted: true }> {
    return this.adminRolesService.delete(code, roleLevel);
  }
}
