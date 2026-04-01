import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { sign, verify } from 'jsonwebtoken';
import { DataSource } from 'typeorm';

import { type Environment } from '../../app/env.schema';
import {
  type PermissionScope,
  type RbacSnapshotPayload,
  SCOPE_ORDER,
  hasEnoughScope,
} from '../rbac.types';

type CacheEntry = {
  token: string;
  payload: RbacSnapshotPayload;
  expiresAtMs: number;
};

const SYSTEM_ALL_PERMISSION_CODE = 'system.all';

@Injectable()
export class RbacSnapshotService {
  private readonly logger = new Logger(RbacSnapshotService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly ttlSeconds: number;
  private readonly secret: string;
  private readonly schema: string;

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService<Environment, true>,
  ) {
    this.ttlSeconds = this.configService.get('RBAC_SNAPSHOT_TTL_SECONDS');
    this.secret =
      this.configService.get('RBAC_SNAPSHOT_SECRET') ??
      this.configService.get('BETTER_AUTH_SECRET');
    this.schema = this.configService.get('DATABASE_SCHEMA');
  }

  /** Remove cached RBAC snapshot for a user (e.g. after role change). */
  invalidateSnapshot(userId: string): void {
    this.cache.delete(userId);
  }

  async getOrIssueSnapshot(userId: string): Promise<CacheEntry> {
    const current = this.cache.get(userId);
    if (current && current.expiresAtMs > Date.now()) {
      return current;
    }

    const payload = await this.buildPayload(userId);
    const token = sign(payload, this.secret, {
      algorithm: 'HS256',
      expiresIn: this.ttlSeconds,
    });
    const next: CacheEntry = {
      token,
      payload,
      expiresAtMs: Date.now() + this.ttlSeconds * 1000,
    };
    this.cache.set(userId, next);
    return next;
  }

  verifySnapshot(token: string): RbacSnapshotPayload | null {
    try {
      const decoded = verify(token, this.secret, {
        algorithms: ['HS256'],
      });
      if (typeof decoded !== 'object' || decoded === null) return null;
      const payload = decoded as RbacSnapshotPayload;
      if (!payload.sub || !payload.permissions) return null;
      if (typeof payload.roleLevel !== 'number') payload.roleLevel = 0;
      return payload;
    } catch {
      return null;
    }
  }

  hasRole(payload: RbacSnapshotPayload, roleCode: string): boolean {
    return payload.roles.includes(roleCode);
  }

  async hasRoleForUser(userId: string, roleCode: string): Promise<boolean> {
    const { payload } = await this.getOrIssueSnapshot(userId);
    return this.hasRole(payload, roleCode);
  }

  can(
    payload: RbacSnapshotPayload,
    permissionCode: string,
    requiredScope: PermissionScope = 'own',
  ): boolean {
    if (payload.permissions[SYSTEM_ALL_PERMISSION_CODE]) {
      return true;
    }
    const grantedScope = payload.permissions[permissionCode];
    if (!grantedScope) return false;
    return hasEnoughScope(grantedScope, requiredScope);
  }

  async canForUser(
    userId: string,
    permissionCode: string,
    requiredScope: PermissionScope = 'own',
  ): Promise<boolean> {
    const { payload } = await this.getOrIssueSnapshot(userId);
    return this.can(payload, permissionCode, requiredScope);
  }

  private async buildPayload(userId: string): Promise<RbacSnapshotPayload> {
    const assignments = await this.dataSource.query<
      Array<{
        role: string;
        role_level: number | null;
        permission: string | null;
        scope: PermissionScope | null;
      }>
    >(
      `
      SELECT r."code" AS role, r."level" AS role_level, p."code" AS permission, rp."scope" AS scope
      FROM "${this.schema}"."user_roles" ur
      JOIN "${this.schema}"."roles" r ON r."id" = ur."roleId"
      LEFT JOIN "${this.schema}"."role_permissions" rp ON rp."roleId" = r."id"
      LEFT JOIN "${this.schema}"."permissions" p ON p."id" = rp."permissionId"
      WHERE ur."userId" = $1
    `,
      [userId],
    );

    const roleSet = new Set<string>();
    let roleLevel = 0;
    const permissions: Record<string, PermissionScope> = {};
    for (const row of assignments) {
      roleSet.add(row.role);
      const l = row.role_level ?? 0;
      if (l > roleLevel) roleLevel = l;
      if (!row.permission || !row.scope) continue;
      const existing = permissions[row.permission];
      if (
        !existing ||
        SCOPE_ORDER.indexOf(row.scope) > SCOPE_ORDER.indexOf(existing)
      ) {
        permissions[row.permission] = row.scope;
      }
    }

    const versionResult = await this.dataSource.query<
      Array<{ version: number }>
    >(
      `
      SELECT COALESCE(
        EXTRACT(EPOCH FROM GREATEST(
          COALESCE(MAX(ur."updatedAt"), to_timestamp(0)),
          COALESCE(MAX(r."updatedAt"), to_timestamp(0)),
          COALESCE(MAX(rp."updatedAt"), to_timestamp(0))
        ))::int,
        0
      ) AS version
      FROM "${this.schema}"."user_roles" ur
      JOIN "${this.schema}"."roles" r ON r."id" = ur."roleId"
      LEFT JOIN "${this.schema}"."role_permissions" rp ON rp."roleId" = r."id"
      WHERE ur."userId" = $1
    `,
      [userId],
    );
    const permVersion = Number(versionResult[0]?.version ?? 0);

    const roles = Array.from(roleSet).sort();
    const role = roles[0] ?? null;

    if (!role) {
      this.logger.debug(`No RBAC roles assigned for user: ${userId}`);
    }

    return {
      sub: userId,
      role,
      roles,
      roleLevel,
      permissions,
      permVersion,
    };
  }
}
