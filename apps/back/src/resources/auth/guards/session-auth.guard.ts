import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

import { PUBLIC_ROUTE_KEY } from '../rbac.constants';
import { SessionAuthService } from '../services/session-auth.service';

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessionAuthService: SessionAuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      PUBLIC_ROUTE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const request = context
      .switchToHttp()
      .getRequest<
        Request & { authUser?: { id: string; sessionToken: string } }
      >();
    const authUser = await this.sessionAuthService.authenticateRequest(request);
    if (!authUser) {
      throw new UnauthorizedException('Authentication required');
    }
    request.authUser = authUser;
    return true;
  }
}
