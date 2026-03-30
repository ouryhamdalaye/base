import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import { json, urlencoded } from 'express';
import helmet from 'helmet';

let cachedAuthHandler:
  | ((req: Request, res: Response) => Promise<void> | void)
  | null = null;

async function getAuthHandler(): Promise<
  (req: Request, res: Response) => Promise<void> | void
> {
  if (cachedAuthHandler) return cachedAuthHandler;
  const { toNodeHandler } = await import('better-auth/node');
  const authModule = process.env.JEST_WORKER_ID
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('./lib/auth') as typeof import('./lib/auth'))
    : await import('./lib/auth.js');
  const { getAuth } = authModule;
  const auth = await getAuth();
  cachedAuthHandler = toNodeHandler(
    auth as Parameters<typeof toNodeHandler>[0],
  );
  return cachedAuthHandler;
}

function toOrigin(value: string): string | null {
  const normalized = value.trim().replace(/^['"]|['"]$/g, '');
  if (!normalized) return null;
  if (/^https?:?$/i.test(normalized)) return null;
  const candidates = [normalized, `https://${normalized}`];
  for (const candidate of candidates) {
    try {
      const parsed = new URL(candidate);
      if (/^https?$/i.test(parsed.hostname)) {
        continue;
      }
      return parsed.origin;
    } catch {
      // ignore and try next candidate
    }
  }
  return null;
}

export function configureApiApp(app: INestApplication): void {
  const logger = new Logger('Bootstrap');
  const configService = app.get(ConfigService);

  // All Nest routes under /api so front rewrite /api/* -> BACK_URL/api/* matches
  app.setGlobalPrefix('api');
  // Disable Express ETag generation to avoid 304 conditional caching behavior
  // on authenticated/user-specific API endpoints.
  const expressApp = app.getHttpAdapter().getInstance();
  if (expressApp && typeof expressApp.set === 'function') {
    expressApp.set('etag', false);
  }

  const isProduction = configService.get<string>('APP_ENV') === 'production';
  app.use(
    helmet({
      contentSecurityPolicy: false, // API-only app; no HTML to protect
      crossOriginResourcePolicy: false,
      strictTransportSecurity: isProduction
        ? {
            maxAge: 31536000, // 1 year
            includeSubDomains: true,
            preload: true,
          }
        : false, // allow HTTP in development (e.g. localhost)
    }),
  );

  const frontUrlRaw = configService.get<string>('FRONT_URL') ?? '';
  const allowedOrigins = frontUrlRaw
    .split(/[,\s]+/)
    .map((value) => value.trim())
    .filter(Boolean)
    .map(toOrigin)
    .filter((value): value is string => Boolean(value));
  const allowedHostnames = allowedOrigins
    .map((origin) => {
      try {
        return new URL(origin).hostname;
      } catch {
        return null;
      }
    })
    .filter((value): value is string => Boolean(value));

  if (!isProduction) {
    logger.log(`
      CORS allowed origins: ${allowedOrigins.join(', ') || '(none)'}`);
  }
  app.enableCors({
    origin: (origin, callback): void => {
      // Non-browser/server-side requests can have no origin.
      if (!origin) {
        callback(null, true);
        return;
      }

      let isAllowed = allowedOrigins.includes(origin);
      if (!isAllowed) {
        try {
          const requestHostname = new URL(origin).hostname;
          isAllowed = allowedHostnames.includes(requestHostname);
        } catch {
          isAllowed = false;
        }
      }
      if (!isAllowed) {
        logger.warn(`CORS blocked origin: ${origin}`);
      }
      callback(null, isAllowed);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Cookie',
      'Cache-Control',
      'Pragma',
    ],
  });

  const authBridge = (
    req: Request,
    res: Response,
    next: NextFunction,
  ): void => {
    void getAuthHandler()
      .then((handler) => handler(req, res))
      .catch((err: unknown) => next(err));
  };
  app.use('/api/auth', authBridge);
  app.use('/auth', authBridge);
  // Nest runs with bodyParser disabled for Better Auth routes.
  // Re-enable JSON parsing for the rest of the API controllers.
  app.use(json({ limit: '1mb' }));
  app.use(
    urlencoded({
      extended: true,
      limit: '1mb',
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('Base App API')
    .setDescription('Backend API for the Base App.')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
}
