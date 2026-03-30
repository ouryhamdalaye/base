import { PASSWORD_POLICY, getPasswordComplexityError } from '@base/auth-policy';
import { config } from 'dotenv';
import { Pool } from 'pg';

import { htmlWithButton, sendEmail } from './email';

config({ path: `.env.${process.env.APP_ENV ?? 'local'}` });
config({ path: '.env', override: false });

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

function parseCsv(value: string | undefined): string[] {
  return (value ?? '')
    .split(/[,\s]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function isLocalOrIpHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  if (normalized === 'localhost' || normalized === '127.0.0.1') return true;
  return /^[0-9.]+$/.test(normalized);
}

function deriveSharedCookieDomain(origin: string): string | undefined {
  try {
    const hostname = new URL(origin).hostname;
    if (isLocalOrIpHostname(hostname)) return undefined;
    const parts = hostname.split('.');
    if (parts.length < 2) return undefined;
    return `.${parts.slice(-2).join('.')}`;
  } catch {
    return undefined;
  }
}

async function assignViewerRoleIfMissing(
  pool: Pool,
  schema: string,
  userId: string,
): Promise<void> {
  await pool.query(
    `
    INSERT INTO "${schema}"."user_roles" ("userId", "roleId")
    SELECT $1, r."id"
    FROM "${schema}"."roles" r
    WHERE r."code" = 'viewer'
    ON CONFLICT ("userId", "roleId") DO NOTHING
  `,
    [userId],
  );
}

let cachedAuth: unknown | null = null;

export async function getAuth(): Promise<unknown> {
  if (cachedAuth) return cachedAuth;

  // Jest's VM runtime can block import() without --experimental-vm-modules.
  const useJestRequireFallback =
    Boolean(process.env.JEST_WORKER_ID) && process.env.NODE_ENV !== 'test-e2e';
  const betterAuthModule = useJestRequireFallback
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('better-auth') as typeof import('better-auth'))
    : await import('better-auth');
  const betterAuthApiModule = useJestRequireFallback
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('better-auth/api') as typeof import('better-auth/api'))
    : await import('better-auth/api');
  const { betterAuth } = betterAuthModule;
  const { APIError, createAuthMiddleware } = betterAuthApiModule;
  const betterAuthPluginsModule = useJestRequireFallback
    ? null
    : await import('better-auth/plugins');
  const bearerPlugin = betterAuthPluginsModule?.bearer ?? null;

  const trustedOrigins = parseCsv(process.env.FRONT_URL)
    .map(toOrigin)
    .filter((value): value is string => Boolean(value));
  const ipAddressHeaders = parseCsv(process.env.BETTER_AUTH_IP_HEADERS);
  const resolvedIpAddressHeaders =
    ipAddressHeaders.length > 0
      ? ipAddressHeaders
      : ['x-forwarded-for', 'x-vercel-forwarded-for', 'x-real-ip'];

  const isProduction = process.env.APP_ENV === 'production';
  const databaseSchema = process.env.DATABASE_SCHEMA ?? 'base';
  const isSafeSchema = /^[A-Za-z_][A-Za-z0-9_]*$/.test(databaseSchema);
  const schemaForSearchPath = isSafeSchema ? databaseSchema : 'base';
  const cookieAttrs = {
    secure: isProduction,
    httpOnly: true,
    sameSite: 'lax' as const,
  };

  const betterAuthBaseUrl =
    toOrigin(process.env.BETTER_AUTH_URL ?? '') ??
    toOrigin(process.env.BACK_URL ?? '') ??
    'http://127.0.0.1:3009';
  const frontAppBaseUrl =
    toOrigin(process.env.FRONT_URL ?? '') ?? betterAuthBaseUrl;
  const explicitCookieDomain = process.env.BETTER_AUTH_COOKIE_DOMAIN?.trim();
  const cookieDomain =
    explicitCookieDomain && explicitCookieDomain.length > 0
      ? explicitCookieDomain.startsWith('.')
        ? explicitCookieDomain
        : `.${explicitCookieDomain}`
      : deriveSharedCookieDomain(frontAppBaseUrl);
  const useSecureCookies =
    process.env.APP_ENV !== 'local' || betterAuthBaseUrl.startsWith('https://');
  const authPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schemaForSearchPath},public`,
  });
  authPool.on('connect', (client) => {
    void client.query(`SET search_path TO ${schemaForSearchPath}, public`);
  });

  cachedAuth = betterAuth({
    baseURL: betterAuthBaseUrl,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins,
    user: {
      additionalFields: {
        firstname: {
          type: 'string',
          required: true,
          input: true,
        },
      },
    },
    advanced: {
      useSecureCookies,
      trustedProxyHeaders: true,
      ipAddress: {
        ipAddressHeaders: resolvedIpAddressHeaders,
      },
      cookies: {
        session_token: {
          attributes: {
            ...cookieAttrs,
            secure: useSecureCookies,
            path: '/',
            ...(cookieDomain && { domain: cookieDomain }),
          },
        },
        session_data: {
          attributes: {
            ...cookieAttrs,
            secure: useSecureCookies,
            path: '/',
            ...(cookieDomain && { domain: cookieDomain }),
          },
        },
        dont_remember: {
          attributes: {
            ...cookieAttrs,
            secure: useSecureCookies,
            path: '/',
            ...(cookieDomain && { domain: cookieDomain }),
          },
        },
      },
    },
    database: authPool,
    emailVerification: {
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }): Promise<void> => {
        const urlObj = new URL(url);
        const callback = urlObj.searchParams.get('callbackURL') ?? '/';
        const defaultLocale = 'fr';
        if (callback === '/' || callback === '') {
          urlObj.searchParams.set(
            'callbackURL',
            `${frontAppBaseUrl}/${defaultLocale}`,
          );
          url = urlObj.toString();
        }
        try {
          await sendEmail({
            to: user.email,
            subject: 'Verify your email address',
            text: `Click the link to verify your email: ${url}`,
            html: htmlWithButton({
              prelude:
                'Please verify your email address by clicking the button below.',
              buttonText: 'Verify email',
              url,
            }),
          });
        } catch (err) {
          if ((err as { code?: string }).code === 'EMAIL_NOT_CONFIGURED') {
            throw new APIError('INTERNAL_SERVER_ERROR', {
              message: 'emailVerificationDeliveryFailed',
            });
          }
          throw err;
        }
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: isProduction,
      minPasswordLength: PASSWORD_POLICY.minLength,
      maxPasswordLength: PASSWORD_POLICY.maxLength,
      sendResetPassword: async ({ user, url }): Promise<void> => {
        try {
          await sendEmail({
            to: user.email,
            subject: 'Reset your password',
            text: `Click the link to reset your password: ${url}`,
            html: htmlWithButton({
              prelude:
                'You requested a password reset. Click the button below to choose a new password.',
              buttonText: 'Reset password',
              url,
            }),
          });
        } catch (err) {
          if ((err as { code?: string }).code === 'EMAIL_NOT_CONFIGURED') {
            throw new APIError('INTERNAL_SERVER_ERROR', {
              message: 'emailResetDeliveryFailed',
            });
          }
          throw err;
        }
      },
      revokeSessionsOnPasswordReset: true,
    },
    hooks: {
      before: createAuthMiddleware((ctx) => {
        const pathsNeedingComplexPasswords = new Set([
          '/sign-up/email',
          '/reset-password',
          '/change-password',
        ]);

        if (!pathsNeedingComplexPasswords.has(ctx.path))
          return Promise.resolve();

        const body = ctx.body as {
          password?: string;
          newPassword?: string;
        } | null;
        const candidatePassword = body?.password ?? body?.newPassword;
        if (!candidatePassword) return Promise.resolve();

        const complexityError = getPasswordComplexityError(candidatePassword);
        if (complexityError) {
          throw new APIError('BAD_REQUEST', {
            message: complexityError,
          });
        }

        return Promise.resolve();
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (!ctx.path.startsWith('/sign-up')) return;
        const createdUserId = ctx.context.newSession?.user?.id;
        if (!createdUserId) return;
        await assignViewerRoleIfMissing(
          authPool,
          schemaForSearchPath,
          createdUserId,
        );
      }),
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 5,
    },
    plugins: bearerPlugin ? [bearerPlugin()] : [],
  });

  return cachedAuth;
}
