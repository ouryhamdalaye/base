import { Controller, Get, UseGuards } from '@nestjs/common';

import { CurrentUser } from './decorators/current-user.decorator';
import { PermissionHealthResponseDto } from './dto/permission-health-response.dto';
import { AdminGuard } from './guards/admin.guard';
import { SessionAuthGuard } from './guards/session-auth.guard';
import type { PermissionScope } from './rbac.types';
import { RbacSnapshotService } from './services/rbac-snapshot.service';

type PermissionProbe = {
  code: string;
  scope: PermissionScope;
  label: string;
};

const PROBES: PermissionProbe[] = [
  { code: 'users.read', scope: 'own', label: 'Read users (own)' },
  { code: 'users.update', scope: 'team', label: 'Update users (team)' },
  {
    code: 'registrations.create',
    scope: 'site',
    label: 'Create registrations (site)',
  },
  { code: 'payments.read', scope: 'site', label: 'Read payments (site)' },
  { code: 'reports.create', scope: 'site', label: 'Create reports (site)' },
  { code: 'admin.update', scope: 'all', label: 'Update admin settings (all)' },
];

@Controller('permission-health')
@UseGuards(SessionAuthGuard, AdminGuard)
export class PermissionHealthController {
  constructor(private readonly rbacSnapshotService: RbacSnapshotService) {}

  @Get()
  async getPermissionHealth(
    @CurrentUser() user: { id: string; userId: number } | null,
  ): Promise<PermissionHealthResponseDto> {
    if (!user?.id) {
      return {
        userId: 0,
        role: null,
        roles: [],
        permVersion: 0,
        actions: PROBES.map((probe) => ({ ...probe, allowed: false })),
      };
    }

    const { payload } = await this.rbacSnapshotService.getOrIssueSnapshot(
      user.id,
    );
    return {
      userId: user.userId,
      role: payload.role,
      roles: payload.roles,
      permVersion: payload.permVersion,
      actions: PROBES.map((probe) => ({
        ...probe,
        allowed: this.rbacSnapshotService.can(payload, probe.code, probe.scope),
      })),
    };
  }
}
