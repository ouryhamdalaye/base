import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import type { Environment } from '../app/env.schema';
import type { PermissionScope } from '../auth/rbac.types';
import type {
  RolePermissionItemDto,
  RolePermissionsListResponseDto,
} from './dto/role-permission-assignment.dto';
import {
  type AssignRolePermissionInput,
  assignRolePermissionSchema,
} from './schemas/role-permission.schema';

@Injectable()
export class AdminRolePermissionsService {
  private readonly schema: string;

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService<Environment, true>,
  ) {
    this.schema = this.configService.get('DATABASE_SCHEMA');
  }

  async getPermissionsForRole(
    roleCode: string,
    scopeFilter?: PermissionScope,
  ): Promise<RolePermissionsListResponseDto> {
    const role = await this.dataSource.query<
      Array<{ id: string; code: string }>
    >(
      `SELECT "id", "code" FROM "${this.schema}"."roles" WHERE "code" = $1 LIMIT 1`,
      [roleCode],
    );
    if (role.length === 0) {
      throw new NotFoundException(`Role "${roleCode}" not found`);
    }
    const roleId = role[0]!.id;

    const rows = await this.dataSource.query<
      Array<{
        permission_id: string;
        permission_code: string;
        permission_label: string;
        scope: string;
      }>
    >(
      scopeFilter
        ? `
      SELECT p."id" AS permission_id, p."code" AS permission_code, p."label" AS permission_label, rp."scope" AS scope
      FROM "${this.schema}"."role_permissions" rp
      JOIN "${this.schema}"."permissions" p ON p."id" = rp."permissionId"
      WHERE rp."roleId" = $1 AND rp."scope" = $2
      ORDER BY p."code"
    `
        : `
      SELECT p."id" AS permission_id, p."code" AS permission_code, p."label" AS permission_label, rp."scope" AS scope
      FROM "${this.schema}"."role_permissions" rp
      JOIN "${this.schema}"."permissions" p ON p."id" = rp."permissionId"
      WHERE rp."roleId" = $1
      ORDER BY p."code"
    `,
      scopeFilter ? [roleId, scopeFilter] : [roleId],
    );

    const permissions: RolePermissionItemDto[] = rows.map((r) => ({
      permissionId: r.permission_id,
      permissionCode: r.permission_code,
      permissionLabel: r.permission_label,
      scope: r.scope,
    }));

    return {
      roleCode,
      permissions,
    };
  }

  private async assertCanManageRolePermissions(
    roleCode: string,
    callerLevel: number,
  ): Promise<{ roleId: string }> {
    if (callerLevel < 10) {
      throw new ForbiddenException(
        'Only super_admin can assign or remove permissions from roles',
      );
    }
    const role = await this.dataSource.query<
      Array<{ id: string; code: string; level: number }>
    >(
      `SELECT "id", "code", COALESCE("level", 0) AS level FROM "${this.schema}"."roles" WHERE "code" = $1 LIMIT 1`,
      [roleCode],
    );
    if (role.length === 0) {
      throw new NotFoundException(`Role "${roleCode}" not found`);
    }
    if (callerLevel <= (role[0]?.level ?? 0)) {
      throw new ForbiddenException(
        'Cannot modify permissions of a role with equal or higher hierarchy level',
      );
    }
    return { roleId: role[0]!.id };
  }

  async assignPermission(
    roleCode: string,
    input: unknown,
    callerLevel: number,
  ): Promise<RolePermissionItemDto> {
    const { roleId } = await this.assertCanManageRolePermissions(
      roleCode,
      callerLevel,
    );

    const parsed = assignRolePermissionSchema.safeParse(input);
    if (!parsed.success) {
      const first = parsed.error.flatten().fieldErrors;
      const msg =
        Object.entries(first)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('; ') || parsed.error.message;
      throw new BadRequestException(msg);
    }
    const { permissionCode, scope } = parsed.data as AssignRolePermissionInput;

    const perm = await this.dataSource.query<
      Array<{ id: string; code: string; label: string }>
    >(
      `SELECT "id", "code", "label" FROM "${this.schema}"."permissions" WHERE "code" = $1 LIMIT 1`,
      [permissionCode],
    );
    if (perm.length === 0) {
      throw new NotFoundException(`Permission "${permissionCode}" not found`);
    }
    const permissionId = perm[0]!.id;

    await this.dataSource.query(
      `
      INSERT INTO "${this.schema}"."role_permissions" ("roleId", "permissionId", "scope")
      VALUES ($1, $2, $3)
      ON CONFLICT ("roleId", "permissionId")
      DO UPDATE SET "scope" = EXCLUDED."scope", "updatedAt" = now()
    `,
      [roleId, permissionId, scope],
    );

    return {
      permissionId,
      permissionCode: perm[0]!.code,
      permissionLabel: perm[0]!.label,
      scope,
    };
  }

  async removePermission(
    roleCode: string,
    permissionCode: string,
    callerLevel: number,
  ): Promise<{ removed: true }> {
    const { roleId } = await this.assertCanManageRolePermissions(
      roleCode,
      callerLevel,
    );

    const perm = await this.dataSource.query<Array<{ id: string }>>(
      `SELECT "id" FROM "${this.schema}"."permissions" WHERE "code" = $1 LIMIT 1`,
      [permissionCode],
    );
    if (perm.length === 0) {
      throw new NotFoundException(`Permission "${permissionCode}" not found`);
    }

    await this.dataSource.query(
      `DELETE FROM "${this.schema}"."role_permissions" WHERE "roleId" = $1 AND "permissionId" = $2`,
      [roleId, perm[0]!.id],
    );
    return { removed: true };
  }
}
