const mockBetterAuth = jest.fn((config: unknown) => config);
const mockSendEmail = jest.fn().mockResolvedValue(undefined);
const mockHtmlWithButton = jest
  .fn()
  .mockImplementation(({ url }: { url: string }) => `<a href="${url}">go</a>`);

class MockAPIError extends Error {
  code: string;

  constructor(code: string, payload: { message?: string }) {
    super(payload.message ?? code);
    this.code = code;
    this.name = 'APIError';
  }
}

jest.mock('better-auth', () => ({
  betterAuth: (config: unknown): unknown => mockBetterAuth(config),
}));

jest.mock('better-auth/api', () => ({
  APIError: MockAPIError,
  createAuthMiddleware: (
    fn: (ctx: PasswordHookContext) => Promise<void> | void,
  ): ((ctx: PasswordHookContext) => Promise<void> | void) => fn,
}));

jest.mock('pg', () => ({
  Pool: jest.fn().mockImplementation(() => ({
    on: jest.fn(),
  })),
}));

jest.mock('./email', () => ({
  sendEmail: (payload: unknown): Promise<void> => mockSendEmail(payload),
  htmlWithButton: (payload: unknown): string =>
    mockHtmlWithButton(payload as { url: string }),
}));

type PasswordHookContext = {
  path: string;
  body?: { password?: string; newPassword?: string } | null;
};

type BetterAuthConfig = {
  rateLimit: { enabled: boolean; window: number; max: number };
  emailAndPassword: {
    requireEmailVerification: boolean;
    minPasswordLength: number;
    maxPasswordLength: number;
    revokeSessionsOnPasswordReset: boolean;
    sendResetPassword: (args: {
      user: { email: string };
      url: string;
    }) => Promise<void>;
  };
  emailVerification: {
    sendVerificationEmail: (args: {
      user: { email: string };
      url: string;
    }) => Promise<void>;
  };
  hooks: {
    before: (ctx: PasswordHookContext) => Promise<void> | void;
  };
};

function setRequiredEnv(appEnv: 'production' | 'local' = 'production'): void {
  process.env.APP_ENV = appEnv;
  process.env.BETTER_AUTH_URL = 'http://localhost:3009';
  process.env.BETTER_AUTH_SECRET = 'test-secret';
  process.env.FRONT_URL = 'http://localhost:3019';
  process.env.DATABASE_URL =
    'postgresql://postgres:postgres@127.0.0.1:54922/postgres';
  process.env.DATABASE_SCHEMA = 'base';
}

async function loadAuthConfig(): Promise<BetterAuthConfig> {
  jest.resetModules();
  mockBetterAuth.mockClear();
  mockSendEmail.mockClear();
  mockHtmlWithButton.mockClear();

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const loaded = require('./auth');
  expect(loaded).toBeDefined();
  await loaded.getAuth();
  expect(mockBetterAuth).toHaveBeenCalledTimes(1);
  const config = mockBetterAuth.mock.calls[0]?.[0];
  expect(config).toBeDefined();
  return config as BetterAuthConfig;
}

describe('auth security config', () => {
  beforeEach(() => {
    setRequiredEnv('production');
  });

  it('enables brute-force protection with strict auth rate limits', async () => {
    const config = await loadAuthConfig();

    expect(config.rateLimit).toEqual({
      enabled: true,
      window: 60,
      max: 5,
    });
  });

  it('requires email verification for sign-in in production', async () => {
    const config = await loadAuthConfig();

    expect(config.emailAndPassword.requireEmailVerification).toBe(true);
  });

  it('does not require email verification outside production', async () => {
    setRequiredEnv('local');
    const config = await loadAuthConfig();

    expect(config.emailAndPassword.requireEmailVerification).toBe(false);
  });

  it('enforces password complexity on sign-up, reset-password and change-password hooks', async () => {
    const config = await loadAuthConfig();
    const beforeHook = config.hooks.before;

    expect(() =>
      beforeHook({
        path: '/sign-up/email',
        body: { password: 'weakpass1' },
      }),
    ).toThrow('Password must include at least one uppercase letter.');

    expect(() =>
      beforeHook({
        path: '/reset-password',
        body: { newPassword: 'Weakpass1' },
      }),
    ).toThrow('Password must include at least one special character.');

    await expect(
      Promise.resolve(
        beforeHook({
          path: '/change-password',
          body: { newPassword: 'StrongPass1!' },
        }),
      ),
    ).resolves.toBeUndefined();
  });

  it('keeps reset flow wired to email sender and session revocation', async () => {
    const config = await loadAuthConfig();

    expect(config.emailAndPassword.revokeSessionsOnPasswordReset).toBe(true);

    await config.emailAndPassword.sendResetPassword({
      user: { email: 'user@example.com' },
      url: 'http://localhost:3019/reset-password?token=abc',
    });

    expect(mockSendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'user@example.com',
        subject: 'Reset your password',
      }),
    );
  });

  it('normalizes default callback for verification email links', async () => {
    const config = await loadAuthConfig();

    await config.emailVerification.sendVerificationEmail({
      user: { email: 'user@example.com' },
      url: 'http://localhost:3009/api/auth/verify-email?callbackURL=%2F',
    });

    expect(mockSendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'user@example.com',
        subject: 'Verify your email address',
        text: expect.stringContaining(
          'callbackURL=http%3A%2F%2Flocalhost%3A3019%2Ffr',
        ),
      }),
    );
  });
});
