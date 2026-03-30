import { createEnv } from '@t3-oss/env-nextjs'
import { z } from 'zod/v4'

export const env = createEnv({
  client: {
    NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3019'),
    NEXT_PUBLIC_API_URL: z.string().url().default('http://127.0.0.1:3009'),
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: z.string().default(''),
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z.string().default(''),
    NEXT_PUBLIC_SUPABASE_URL: z
      .string()
      .url()
      .default('https://placeholder.supabase.co'),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().default(''),
    NEXT_PUBLIC_AUTH_EMAIL_RATE_LIMIT: z
      .string()
      .default('10')
      .transform((value) => parseInt(value, 10)),
    NEXT_PUBLIC_APP_ENV: z
      .enum(['production', 'develop', 'staging', 'preview', 'local'])
      .default('local'),
    NEXT_PUBLIC_APP_VERSION: z.string().default('front@0.0.0-dev')
  },
  runtimeEnv: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
    NEXT_PUBLIC_APP_VERSION: process.env.NEXT_PUBLIC_APP_VERSION,
    NEXT_PUBLIC_GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY:
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_AUTH_EMAIL_RATE_LIMIT:
      process.env.NEXT_PUBLIC_AUTH_EMAIL_RATE_LIMIT
  },
  emptyStringAsUndefined: true,
  // eslint-disable-next-line turbo/no-undeclared-env-vars
  skipValidation: !!process.env.SKIP_ENV_VALIDATION
})
