import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import type { Environment } from '../app/env.schema';
import type { UserRolesResponseDto } from './dto/user-roles-response.dto';
import type { RbacSnapshotPayload } from '../auth/rbac.types';
import {
  type AddUserRoleInput,
  addUserRoleSchema,
} from './schemas/user-role.schema';
import { RbacSnapshotService } from '../auth/services/rbac-snapshot.service';
import { SessionAuthService } from '../auth/services/session-auth.service';

const SUPER_ADMIN_CODE = 'super_admin';

@Injectable()
export class AdminUserRolesService {
  private readonly schema: string;

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService<Environment, true>,
    private readonly rbacSnapshotService: RbacSnapshotService,
    private readonly sessionAuthService: SessionAuthService,
  ) {
    this.schema = this.configService.get('DATABASE_SCHEMA');
  }

  /** Resolve id param: if numeric (public user_id), map to auth uuid; else treat as uuid. */
  private async resolveToAuthUserId(id: string): Promise<string> {
    const trimmed = id.trim();
    if (/^\d+$/.test(trimmed)) {
      const row = await this.dataSource.query<Array<{ id: string }>>(
        `SELECT "id" FROM "${this.schema}"."user" WHERE "user_id" = $1 LIMIT 1`,
        [parseInt(trimmed, 10)],
      );
      if (row.length === 0) {
        throw new NotFoundException('User not found');
      }
      return row[0]!.id;
    }
    return trimmed;
  }

  async listUsers(): Promise<{
    users: Array<{
      userId: number;
      email: string;
      name: string | null;
      firstname: string | null;
    }>;
  }> {
    const rows = await this.dataSource.query<
      Array<{
        user_id: number;
        email: string;
        name: string | null;
        firstname: string | null;
      }>
    >(
      `SELECT "user_id", "email", "name", "firstname"
       FROM "${this.schema}"."user"
       ORDER BY "user_id"`,
    );
    return {
      users: rows.map((r) => ({
        userId: r.user_id,
        email: r.email,
        name: r.name,
        firstname: r.firstname,
      })),
    };
  }

  async getRolesForUser(idParam: string): Promise<UserRolesResponseDto> {
    const userId = await this.resolveToAuthUserId(idParam);
    const user = await this.dataSource.query<
      Array<{
        id: string;
        user_id: number;
        email: string;
        name: string | null;
        firstname: string | null;
      }>
    >(
      `SELECT "id", "user_id", "email", "name", "firstname"
       FROM "${this.schema}"."user" WHERE "id" = $1 LIMIT 1`,
      [userId],
    );
    if (user.length === 0) {
      throw new NotFoundException('User not found');
    }
    const u = user[0]!;
    const roles = await this.dataSource.query<
      Array<{ id: string; code: string; label: string }>
    >(
      `SELECT r."id", r."code", r."label"
       FROM "${this.schema}"."user_roles" ur
       JOIN "${this.schema}"."roles" r ON r."id" = ur."roleId"
       WHERE ur."userId" = $1
       ORDER BY r."code"`,
      [userId],
    );
    return {
      user: {
        userId: u.user_id,
        email: u.email,
        name: u.name,
        firstname: u.firstname,
      },
      roles: roles.map((r) => ({
        id: r.id,
        code: r.code,
        label: r.label,
      })),
    };
  }

  async addRole(
    idParam: string,
    body: unknown,
    caller: RbacSnapshotPayload,
  ): Promise<UserRolesResponseDto> {
    const parsed = addUserRoleSchema.safeParse(body);
    if (!parsed.success) {
      const first = parsed.error.flatten().fieldErrors;
      const msg =
        Object.entries(first)
          .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
          .join('; ') || parsed.error.message;
      throw new BadRequestException(msg);
    }
    const { roleId } = parsed.data as AddUserRoleInput;
    const userId = await this.resolveToAuthUserId(idParam);

    await this.enforceCallerCanManageUserRoles(
      caller,
      userId,
      roleId,
      'assign',
    );

    const userRow = await this.dataSource.query<Array<{ id: string }>>(
      `SELECT "id" FROM "${this.schema}"."user" WHERE "id" = $1 LIMIT 1`,
      [userId],
    );
    if (userRow.length === 0) {
      throw new NotFoundException('User not found');
    }

    const roleRow = await this.dataSource.query<
      Array<{ id: string; code: string }>
    >(
      `SELECT "id", "code" FROM "${this.schema}"."roles" WHERE "id" = $1 LIMIT 1`,
      [roleId],
    );
    if (roleRow.length === 0) {
      throw new NotFoundException('Role not found');
    }

    const existing = await this.dataSource.query<Array<{ n: number }>>(
      `SELECT 1 AS n FROM "${this.schema}"."user_roles"
       WHERE "userId" = $1 AND "roleId" = $2 LIMIT 1`,
      [userId, roleId],
    );
    if (existing.length > 0) {
      throw new ConflictException('Role already assigned to this user');
    }

    await this.dataSource.query(
      `INSERT INTO "${this.schema}"."user_roles" ("userId", "roleId")
       VALUES ($1, $2)
       ON CONFLICT ("userId", "roleId") DO NOTHING`,
      [userId, roleId],
    );
    return this.getRolesForUser(idParam);
  }

  async removeRole(
    idParam: string,
    roleId: string,
    caller: RbacSnapshotPayload,
  ): Promise<UserRolesResponseDto> {
    const userId = await this.resolveToAuthUserId(idParam);
    await this.enforceCallerCanManageUserRoles(
      caller,
      userId,
      roleId,
      'remove',
    );

    const roleRow = await this.dataSource.query<
      Array<{ id: string; code: string }>
    >(
      `SELECT "id", "code" FROM "${this.schema}"."roles" WHERE "id" = $1 LIMIT 1`,
      [roleId],
    );
    if (roleRow.length === 0) {
      throw new NotFoundException('Role not found');
    }
    const roleCode = roleRow[0]!.code;

    const assignment = await this.dataSource.query<Array<{ n: number }>>(
      `SELECT 1 AS n FROM "${this.schema}"."user_roles"
       WHERE "userId" = $1 AND "roleId" = $2 LIMIT 1`,
      [userId, roleId],
    );
    if (assignment.length === 0) {
      throw new ConflictException('Role is not assigned to this user');
    }

    if (roleCode === SUPER_ADMIN_CODE) {
      const superAdminCount = await this.dataSource.query<
        Array<{ cnt: string }>
      >(
        `SELECT COUNT(*)::text AS cnt FROM "${this.schema}"."user_roles" ur
         JOIN "${this.schema}"."roles" r ON r."id" = ur."roleId"
         WHERE r."code" = $1`,
        [SUPER_ADMIN_CODE],
      );
      const cnt = parseInt(superAdminCount[0]?.cnt ?? '0', 10);
      if (cnt <= 1) {
        throw new BadRequestException(
          'Cannot remove the last super_admin from the system',
        );
      }
    }

    await this.dataSource.query(
      `DELETE FROM "${this.schema}"."user_roles"
       WHERE "userId" = $1 AND "roleId" = $2`,
      [userId, roleId],
    );
    await this.assignViewerRoleIfNone(userId);
    this.rbacSnapshotService.invalidateSnapshot(userId);
    await this.sessionAuthService.invalidateSessionsForUser(userId);
    return this.getRolesForUser(idParam);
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

  private async enforceCallerCanManageUserRoles(
    caller: RbacSnapshotPayload,
    targetUserId: string,
    roleId: string,
    _action: 'assign' | 'remove',
  ): Promise<void> {
    if (caller.sub === targetUserId) {
      throw new ForbiddenException('You cannot change your own roles');
    }

    const isSuperAdmin = caller.roles.includes(SUPER_ADMIN_CODE);
    const isAdmin = caller.roles.includes('admin');
    if (!isSuperAdmin && !isAdmin) {
      throw new ForbiddenException(
        'Only admin or super_admin can manage user roles',
      );
    }

    const roleRow = await this.dataSource.query<Array<{ code: string }>>(
      `SELECT "code" FROM "${this.schema}"."roles" WHERE "id" = $1 LIMIT 1`,
      [roleId],
    );
    const roleCode = roleRow[0]?.code;
    if (roleCode === SUPER_ADMIN_CODE && !isSuperAdmin) {
      throw new ForbiddenException(
        'Only super_admin can assign or remove the super_admin role',
      );
    }

    const targetUserRoles = await this.dataSource.query<
      Array<{ code: string }>
    >(
      `SELECT r."code" FROM "${this.schema}"."user_roles" ur
       JOIN "${this.schema}"."roles" r ON r."id" = ur."roleId"
       WHERE ur."userId" = $1`,
      [targetUserId],
    );
    const targetHasSuperAdmin = targetUserRoles.some(
      (r) => r.code === SUPER_ADMIN_CODE,
    );
    if (targetHasSuperAdmin && !isSuperAdmin) {
      throw new ForbiddenException(
        'Only super_admin can modify a user who has the super_admin role',
      );
    }
  }
}
