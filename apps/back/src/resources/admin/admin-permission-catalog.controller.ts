import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { AdminPermissionCatalogService } from './admin-permission-catalog.service';
import type { PermissionListItemDto } from './dto/permission-list-item.dto';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { RoleLevel } from '../auth/decorators/role-level.decorator';
import { RbacGuard } from '../auth/guards/rbac.guard';
import { SessionAuthGuard } from '../auth/guards/session-auth.guard';

@Controller('admin/permission-catalog')
@UseGuards(SessionAuthGuard, RbacGuard)
@RequirePermissions({ code: 'admin.update', scope: 'all' })
export class AdminPermissionCatalogController {
  constructor(private readonly catalog: AdminPermissionCatalogService) {}

  @Get()
  async list(): Promise<{ permissions: PermissionListItemDto[] }> {
    const permissions = await this.catalog.findAll();
    return { permissions };
  }

  @Post()
  async create(
    @Body() body: unknown,
    @RoleLevel() roleLevel: number,
  ): Promise<PermissionListItemDto> {
    return this.catalog.create(body, roleLevel);
  }

  @Patch(':code')
  async update(
    @Param('code') code: string,
    @Body() body: unknown,
    @RoleLevel() roleLevel: number,
  ): Promise<PermissionListItemDto> {
    return this.catalog.update(code, body, roleLevel);
  }

  @Delete(':code')
  async delete(
    @Param('code') code: string,
    @RoleLevel() roleLevel: number,
  ): Promise<{ deleted: true }> {
    return this.catalog.delete(code, roleLevel);
  }
}
