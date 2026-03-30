import { Controller, Get, Logger, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';

import { CurrentUser } from './decorators/current-user.decorator';
import { SessionAuthGuard } from './guards/session-auth.guard';

function extractCookieNames(cookieHeader?: string): string[] {
  if (!cookieHeader) return [];
  return cookieHeader
    .split(';')
    .map((part) => part.trim().split('=')[0])
    .filter((value): value is string => Boolean(value));
}

type DebugPayload = {
  hasAuthHeader: boolean;
  authPrefix: string | null;
  hasCookieHeader: boolean;
  cookieNames: string[];
  origin: string | null;
  host: string | null;
};

// TODO(auth-debug): temporary diagnostics controller; remove when bearer flow is stable.
@Controller()
export class AuthDebugController {
  private readonly logger = new Logger(AuthDebugController.name);

  private applyNoStore(res: Response): void {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, private',
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }

  private logCacheDiagnostics(
    route: string,
    req: Request,
    res: Response,
  ): void {
    this.logger.debug(
      `Cache diagnostics ${route} ${JSON.stringify({
        ifNoneMatch: req.headers['if-none-match'] ?? null,
        ifModifiedSince: req.headers['if-modified-since'] ?? null,
        statusCode: res.statusCode,
        cacheControl: res.getHeader('cache-control') ?? null,
        etag: res.getHeader('etag') ?? null,
        lastModified: res.getHeader('last-modified') ?? null,
      })}`,
    );
  }

  @Get('auth-health')
  getAuthHealth(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): DebugPayload {
    this.applyNoStore(res);
    res.setHeader('X-Debug-App', 'nest-auth-health');
    const payload = {
      hasAuthHeader: Boolean(req.headers.authorization),
      authPrefix: req.headers.authorization?.slice(0, 20) ?? null,
      hasCookieHeader: Boolean(req.headers.cookie),
      cookieNames: extractCookieNames(req.headers.cookie),
      origin: req.headers.origin ?? null,
      host: req.headers.host ?? null,
    };
    this.logCacheDiagnostics('/api/auth-health', req, res);
    return payload;
  }

  @Get('debug-auth')
  @UseGuards(SessionAuthGuard)
  getDebugAuth(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @CurrentUser()
    user: { id: string; userId: number; sessionToken: string } | null,
  ): DebugPayload & { authenticated: boolean; authUserId: string | null } {
    this.applyNoStore(res);
    const payload = {
      hasAuthHeader: Boolean(req.headers.authorization),
      authPrefix: req.headers.authorization?.slice(0, 20) ?? null,
      hasCookieHeader: Boolean(req.headers.cookie),
      cookieNames: extractCookieNames(req.headers.cookie),
      origin: req.headers.origin ?? null,
      host: req.headers.host ?? null,
      authenticated: Boolean(user?.id),
      authUserId: user?.id ?? null,
    };
    this.logCacheDiagnostics('/api/debug-auth', req, res);
    return payload;
  }
}
