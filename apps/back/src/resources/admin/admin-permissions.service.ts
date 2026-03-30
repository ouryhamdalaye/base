import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import type { Environment } from '../app/env.schema';
import type { PermissionScope } from '../auth/rbac.types';
import type { ToggleUserRoleResponseDto } from './dto/toggle-user-role-response.dto';
import type { ToggleUserRoleDto } from './dto/toggle-user-role.dto';
import type {
  UserPermissionRowDto,
  UserPermissionsMatrixResponseDto,
} from './dto/user-permissions-matrix-response.dto';
import { RbacSnapshotService } from '../auth/services/rbac-snapshot.service';
import { SessionAuthService } from '../auth/services/session-auth.service';

@Injectable()
export class AdminPermissionsService {
  private readonly schema: string;
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService<Environment, true>,
    private readonly rbacSnapshotService: RbacSnapshotService,
    private readonly sessionAuthService: SessionAuthService,
  ) {
    this.schema = this.configService.get('DATABASE_SCHEMA');
  }

  async getUserPermissionsMatrix(): Promise<UserPermissionsMatrixResponseDto> {
    const roleRows = await this.dataSource.query<
      Array<{ code: string; label: string }>
    >(`SELECT "code", "label" FROM "${this.schema}"."roles" ORDER BY "code"`);
    const permissionRows = await this.dataSource.query<
      Array<{ code: string; label: string }>
    >(
      `SELECT "code", "label" FROM "${this.schema}"."permissions" ORDER BY "code"`,
    );

    const users = await this.dataSource.query<
      Array<{
        id: string;
        user_id: number | null;
        email: string;
        name: string | null;
        firstname: string | null;
      }>
    >(
      `SELECT "id", "user_id", "email", "name", "firstname" FROM "${this.schema}"."user" ORDER BY "user_id"`,
    );
    const userIds = users.map((u) => u.id);

    const roleAssignments = userIds.length
      ? await this.dataSource.query<
          Array<{
            user_id: string;
            role_code: string;
            permission_code: string | null;
            scope: PermissionScope | null;
          }>
        >(
          `
          SELECT ur."userId" AS user_id, r."code" AS role_code, p."code" AS permission_code, rp."scope" AS scope
          FROM "${this.schema}"."user_roles" ur
          JOIN "${this.schema}"."roles" r ON r."id" = ur."roleId"
          LEFT JOIN "${this.schema}"."role_permissions" rp ON rp."roleId" = r."id"
          LEFT JOIN "${this.schema}"."permissions" p ON p."id" = rp."permissionId"
          WHERE ur."userId" = ANY($1::text[])
        `,
          [userIds],
        )
      : [];

    const rolesByUser = new Map<string, Set<string>>();
    for (const row of roleAssignments) {
      const current = rolesByUser.get(row.user_id) ?? new Set<string>();
      current.add(row.role_code);
      rolesByUser.set(row.user_id, current);
    }

    const rolePermSet = new Map<string, Set<string>>();
    for (const row of roleAssignments) {
      if (!row.permission_code) continue;
      const key = `${row.user_id}::${row.permission_code}`;
      rolePermSet.set(key, new Set<string>(['role']));
    }

    const rows: UserPermissionRowDto[] = users.map((user) => {
      const permissions = permissionRows.map((p) => {
        const key = `${user.id}::${p.code}`;
        const fromRole = rolePermSet.has(key);
        return {
          code: p.code,
          label: p.label,
          scope: 'all' as const,
          allowed: fromRole,
          source: (fromRole ? 'role' : 'none') as 'role' | 'none',
        };
      });
      return {
        userId: typeof user.user_id === 'number' ? user.user_id : 0,
        email: user.email,
        name: user.name,
        firstname: user.firstname ?? null,
        label: user.name?.trim() ? user.name.trim() : user.email,
        roles: Array.from(rolesByUser.get(user.id) ?? []).sort(),
        hasPublicUserId: typeof user.user_id === 'number' && user.user_id > 0,
        hasInitialRole: (rolesByUser.get(user.id)?.size ?? 0) > 0,
        permissions,
      };
    });
    const usersWithoutPublicIdCount = rows.filter(
      (row) => !row.hasPublicUserId,
    ).length;
    const usersWithoutRoleCount = rows.filter(
      (row) => !row.hasInitialRole,
    ).length;

    return {
      roles: roleRows.map((r) => ({ code: r.code, label: r.label })),
      permissions: permissionRows.map((p) => ({
        code: p.code,
        label: p.label,
      })),
      usersWithoutPublicIdCount,
      usersWithoutRoleCount,
      users: rows,
    };
  }

  async toggleUserRole(
    input: ToggleUserRoleDto,
  ): Promise<ToggleUserRoleResponseDto> {
    if (
      !Number.isInteger(input.userId) ||
      input.userId <= 0 ||
      typeof input.roleCode !== 'string' ||
      input.roleCode.trim() === '' ||
      typeof input.enabled !== 'boolean'
    ) {
      return {
        ok: false,
        code: 'INVALID_INPUT',
        message:
          'Invalid payload. Expected { userId:number, roleCode:string, enabled:boolean }.',
      };
    }

    try {
      // id (uuid) is backend-only; we resolve userId (public id) to uuid internally
      const userRow = await this.dataSource.query<Array<{ id: string }>>(
        `SELECT "id" FROM "${this.schema}"."user" WHERE "user_id" = $1 LIMIT 1`,
        [input.userId],
      );
      const authUserUuid = userRow[0]?.id;
      if (!authUserUuid) {
        return {
          ok: false,
          code: 'USER_NOT_FOUND',
          message: `User ${input.userId} not found`,
        };
      }

      const roleRow = await this.dataSource.query<Array<{ id: string }>>(
        `SELECT "id" FROM "${this.schema}"."roles" WHERE "code" = $1 LIMIT 1`,
        [input.roleCode],
      );
      const roleId = roleRow[0]?.id;
      if (!roleId) {
        return {
          ok: false,
          code: 'ROLE_NOT_FOUND',
          message: `Role ${input.roleCode} not found`,
        };
      }

      const roleState = await this.dataSource.query<
        Array<{ has_state: boolean }>
      >(
        `
        SELECT EXISTS (
          SELECT 1
          FROM "${this.schema}"."user_roles"
          WHERE "userId" = $1
        ) AS has_state
      `,
        [authUserUuid],
      );
      const hasInitialRole = Boolean(roleState[0]?.has_state);
      if (!hasInitialRole) {
        return {
          ok: false,
          code: 'MISSING_INITIAL_ROLE',
          message:
            'User has no initial role assignment. A default role must be assigned first.',
        };
      }

      if (input.enabled) {
        await this.dataSource.query(
          `
          INSERT INTO "${this.schema}"."user_roles" ("userId", "roleId")
          VALUES ($1, $2)
          ON CONFLICT ("userId", "roleId")
          DO NOTHING
        `,
          [authUserUuid, roleId],
        );
        return { ok: true };
      }

      await this.dataSource.query(
        `
        DELETE FROM "${this.schema}"."user_roles"
        WHERE "userId" = $1 AND "roleId" = $2
      `,
        [authUserUuid, roleId],
      );
      await this.assignViewerRoleIfNone(authUserUuid);
      this.rbacSnapshotService.invalidateSnapshot(authUserUuid);
      await this.sessionAuthService.invalidateSessionsForUser(authUserUuid);
      return { ok: true };
    } catch {
      return {
        ok: false,
        code: 'TOGGLE_FAILED',
        message: 'Unable to update user role right now. Please retry.',
      };
    }
  }

  /** If user has no roles left, assign viewer role as safeguard. */
  private async assignViewerRoleIfNone(authUserId: string): Promise<void> {
    const countResult = await this.dataSource.query<Array<{ n: string }>>(
      `SELECT COUNT(*)::text AS n FROM "${this.schema}"."user_roles"
       WHERE "userId" = $1`,
      [authUserId],
    );
    const n = parseInt(countResult[0]?.n ?? '0', 10);
    if (n > 0) return;
    await this.dataSource.query(
      `INSERT INTO "${this.schema}"."user_roles" ("userId", "roleId")
       SELECT $1, r."id" FROM "${this.schema}"."roles" r
       WHERE r."code" = 'viewer'
       ON CONFLICT ("userId", "roleId") DO NOTHING`,
      [authUserId],
    );
  }
}
