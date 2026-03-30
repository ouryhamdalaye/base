import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

import { RbacSnapshotService } from '../services/rbac-snapshot.service';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly rbacSnapshotService: RbacSnapshotService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { authUser?: { id: string } }>();
    const userId = request.authUser?.id;
    if (!userId) {
      throw new ForbiddenException('User context missing for authorization');
    }

    const { payload } =
      await this.rbacSnapshotService.getOrIssueSnapshot(userId);
    const allowed = this.rbacSnapshotService.can(
      payload,
      'admin.update',
      'all',
    );
    if (!allowed) {
      throw new ForbiddenException('Admin access required');
    }
    return true;
  }
}
