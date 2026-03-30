import { z } from 'zod';

const urlWithOptionalProtocol = z.preprocess((value) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://${trimmed}`;
}, z.string().url());

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3009),
  BACK_URL: urlWithOptionalProtocol,
  FRONT_URL: urlWithOptionalProtocol,
  BETTER_AUTH_URL: urlWithOptionalProtocol,
  BETTER_AUTH_SECRET: z.string().min(1),
  RBAC_SNAPSHOT_SECRET: z.string().optional(),
  RBAC_SNAPSHOT_TTL_SECONDS: z.coerce.number().int().positive().default(120),

  APP_ENV: z
    .enum(['production', 'develop', 'preview', 'local', 'staging'])
    .default('local'),
  APP_VERSION: z.string().default('back@0.0.0-dev'),

  DATABASE_URL: z.string().url(),
  DATABASE_SCHEMA: z.string().default('base'),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),

  // SMTP (email verification, password reset). Optional in local/dev; required in production by app logic.
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().min(1).optional(),
  SMTP_PASSWORD: z.string().min(1).optional(),
  SMTP_FROM: z.string().min(1).optional(),
});

export type Environment = z.infer<typeof envSchema>;

export function validate(config: Record<string, unknown>): Environment {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    console.error('❌ Invalid environment variables:', result.error.issues);
    throw new Error('Invalid environment variables');
  }

  return result.data;
}
