import { Controller, Get, Logger, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';

import { CurrentUser } from './decorators/current-user.decorator';
import type { MeRolesResponseDto } from './dto/me-roles-response.dto';
import { SessionAuthGuard } from './guards/session-auth.guard';
import { RbacSnapshotService } from './services/rbac-snapshot.service';

@Controller('me')
@UseGuards(SessionAuthGuard)
export class MeController {
  private readonly logger = new Logger(MeController.name);

  constructor(private readonly rbacSnapshotService: RbacSnapshotService) {}

  @Get('roles')
  async getMyRoles(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentUser() user: { id: string } | null,
  ): Promise<MeRolesResponseDto> {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, private',
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('X-Debug-App', 'nest-me-roles');
    res.setHeader('X-Debug-Auth', 'ok');
    this.logger.debug(
      `Cache diagnostics /api/me/roles ${JSON.stringify({
        ifNoneMatch: req.headers['if-none-match'] ?? null,
        ifModifiedSince: req.headers['if-modified-since'] ?? null,
      })}`,
    );

    if (!user?.id) {
      this.logger.debug(
        `Cache response /api/me/roles ${JSON.stringify({
          statusCode: res.statusCode,
          cacheControl: res.getHeader('cache-control') ?? null,
          etag: res.getHeader('etag') ?? null,
          lastModified: res.getHeader('last-modified') ?? null,
        })}`,
      );
      return { roles: [], roleLevel: 0 };
    }
    this.logger.debug(`RBAC path reached for user ${user.id}`);
    const { payload } = await this.rbacSnapshotService.getOrIssueSnapshot(
      user.id,
    );
    this.logger.debug(
      `Cache response /api/me/roles ${JSON.stringify({
        statusCode: res.statusCode,
        cacheControl: res.getHeader('cache-control') ?? null,
        etag: res.getHeader('etag') ?? null,
        lastModified: res.getHeader('last-modified') ?? null,
      })}`,
    );
    return { roles: payload.roles, roleLevel: payload.roleLevel ?? 0 };
  }
}
