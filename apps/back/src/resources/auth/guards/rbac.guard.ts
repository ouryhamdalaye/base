import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import type { PermissionRequirement } from '../decorators/permissions.decorator';
import {
  REQUIRED_PERMISSIONS_KEY,
  REQUIRED_ROLES_KEY,
} from '../rbac.constants';
import { RbacSnapshotService } from '../services/rbac-snapshot.service';

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbacSnapshotService: RbacSnapshotService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles =
      this.reflector.getAllAndOverride<string[]>(REQUIRED_ROLES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    const requiredPermissions =
      this.reflector.getAllAndOverride<PermissionRequirement[]>(
        REQUIRED_PERMISSIONS_KEY,
        [context.getHandler(), context.getClass()],
      ) ?? [];

    if (requiredRoles.length === 0 && requiredPermissions.length === 0) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<
        Request & { authUser?: { id: string }; roleLevel?: number }
      >();
    const userId = request.authUser?.id;
    if (!userId) {
      throw new ForbiddenException('User context missing for authorization');
    }

    const { payload } =
      await this.rbacSnapshotService.getOrIssueSnapshot(userId);
    request.roleLevel = payload.roleLevel ?? 0;

    for (const role of requiredRoles) {
      if (!this.rbacSnapshotService.hasRole(payload, role)) {
        throw new ForbiddenException(`Missing role: ${role}`);
      }
    }

    for (const permission of requiredPermissions) {
      const ok = this.rbacSnapshotService.can(
        payload,
        permission.code,
        permission.scope ?? 'own',
      );
      if (!ok) {
        throw new ForbiddenException(`Missing permission: ${permission.code}`);
      }
    }

    return true;
  }
}
