import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import type { Request } from 'express';
import { DataSource } from 'typeorm';

import type { Environment } from '../../app/env.schema';
import type { AuthenticatedUser } from '../decorators/current-user.decorator';

type SessionCacheEntry = {
  user: AuthenticatedUser;
  expiresAtMs: number;
};

@Injectable()
export class SessionAuthService {
  private readonly logger = new Logger(SessionAuthService.name);
  private readonly cache = new Map<string, SessionCacheEntry>();
  private readonly schema: string;

  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly configService: ConfigService<Environment, true>,
  ) {
    this.schema = this.configService.get('DATABASE_SCHEMA');
  }

  async authenticateRequest(req: Request): Promise<AuthenticatedUser | null> {
    const sessionToken = this.extractSessionToken(req);
    if (sessionToken) {
      const cached = this.cache.get(sessionToken);
      if (cached && cached.expiresAtMs > Date.now()) {
        return cached.user;
      }
    }
    try {
      const { getAuth } = await import('../../../lib/auth.js');
      const auth = (await getAuth()) as {
        api?: {
          getSession?: (input: { headers: Headers }) => Promise<
            | {
                user: { id: string };
                session: { token: string; expiresAt: string | Date };
              }
            | null
            | undefined
          >;
        };
      };
      const getSession = auth.api?.getSession;
      if (!getSession) {
        this.logger.warn('Better Auth getSession API is unavailable');
        return null;
      }

      const headers = new Headers();
      const reqHeaders = (req as Request & { headers?: unknown }).headers as
        | Record<string, string | string[] | undefined>
        | undefined;
      for (const [key, value] of Object.entries(reqHeaders ?? {})) {
        if (typeof value === 'string') headers.set(key, value);
        if (Array.isArray(value)) headers.set(key, value.join(','));
      }
      const diagnostics = {
        hasAuthHeader: Boolean(req.headers.authorization),
        authPrefix: req.headers.authorization?.slice(0, 20) ?? null,
        hasCookieHeader: Boolean(req.headers.cookie),
        cookieNames: this.extractCookieNames(req.headers.cookie),
        origin: req.headers.origin ?? null,
        host: req.headers.host ?? null,
      };
      this.logger.debug(
        `Auth resolution attempt ${JSON.stringify({
          ...diagnostics,
          extractedToken: Boolean(sessionToken),
        })}`,
      );

      const session = await getSession({ headers });
      if (session?.user?.id && session?.session?.token) {
        const user = await this.buildAndCacheUser(
          session.user.id,
          session.session.token,
          session.session.expiresAt,
          sessionToken,
        );
        this.logger.debug(
          `Auth resolution succeeded ${JSON.stringify({
            ...diagnostics,
            authUserId: user.id,
          })}`,
        );
        return user;
      }

      this.logger.warn(
        `Session not resolved ${JSON.stringify({
          ...diagnostics,
          extractedToken: Boolean(sessionToken),
        })}`,
      );
      return null;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Session resolution failed: ${message}`);
      return null;
    }
  }

  private async resolvePublicUserId(
    authUserUuid: string,
  ): Promise<number | null> {
    const rows = await this.dataSource.query<Array<{ user_id: number }>>(
      `
      SELECT "user_id"
      FROM "${this.schema}"."user"
      WHERE "id" = $1
      LIMIT 1
    `,
      [authUserUuid],
    );
    const userId = rows[0]?.user_id;
    return typeof userId === 'number' ? userId : null;
  }

  private async buildAndCacheUser(
    authUserId: string,
    token: string,
    expiresAt: string | Date,
    aliasToken?: string | null,
  ): Promise<AuthenticatedUser> {
    const publicUserId = await this.resolvePublicUserId(authUserId);
    if (publicUserId === null) {
      this.logger.debug(
        `No public user_id for auth user UUID: ${authUserId}; auth still allowed (RBAC uses id)`,
      );
    }

    const user: AuthenticatedUser = {
      id: authUserId,
      userId: publicUserId ?? 0,
      sessionToken: token,
    };

    const expiresAtMs = new Date(expiresAt).getTime();
    this.cache.set(token, { user, expiresAtMs });
    if (aliasToken && aliasToken !== token) {
      this.cache.set(aliasToken, { user, expiresAtMs });
    }
    return user;
  }

  /**
   * Revoke all sessions for a user (e.g. after role change).
   * Deletes session rows in DB and clears in-memory cache for that user.
   */
  async invalidateSessionsForUser(authUserId: string): Promise<void> {
    await this.dataSource.query(
      `DELETE FROM "${this.schema}"."session" WHERE "userId" = $1`,
      [authUserId],
    );
    for (const [token, entry] of this.cache.entries()) {
      if (entry.user.id === authUserId) {
        this.cache.delete(token);
      }
    }
  }

  private extractSessionToken(req: Request): string | null {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.slice('Bearer '.length).trim();
    }
    return null;
  }

  // TODO(auth-debug): temporary diagnostic helper; remove once bearer transport is stable.
  private extractCookieNames(cookieHeader?: string): string[] {
    if (!cookieHeader) return [];
    return cookieHeader
      .split(';')
      .map((part) => part.trim().split('=')[0])
      .filter((value): value is string => Boolean(value));
  }
}
