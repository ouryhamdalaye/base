# Auth Security Implementation

## Scope

This document describes the current authentication security implementation across:

- `apps/back` (NestJS + Better Auth)
- `apps/front` (Next.js client + auth UX protections)
- `packages/auth-policy` (shared password policy source of truth)

It also lists production operational requirements and P1 hardening next steps.

## Current Security Controls

### Backend Auth Configuration

Source: `apps/back/src/lib/auth.ts`

- Better Auth enabled with explicit:
  - `baseURL` from `BETTER_AUTH_URL`
  - `secret` from `BETTER_AUTH_SECRET`
  - `trustedOrigins` derived from `FRONT_URL` and normalized to strict origin format
- Secure cookie configuration:
  - `httpOnly: true`
  - `sameSite: 'lax'`
  - `secure: true` in production (`APP_ENV === 'production'`)
- Email and password auth:
  - enabled
  - `requireEmailVerification: true` in production
  - `revokeSessionsOnPasswordReset: true`
- Auth rate limiting enabled:
  - `window: 60`
  - `max: 5`

### Server-Side Password Policy Enforcement

Sources:

- `packages/auth-policy/index.js`
- `apps/back/src/lib/auth.ts`

Implemented as a shared policy package consumed by backend and frontend:

- Minimum length: 8
- Maximum length: 128
- Must include:
  - uppercase
  - lowercase
  - number
  - special character

Backend enforces this in Better Auth `hooks.before` for:

- `/sign-up/email`
- `/reset-password`
- `/change-password`

Weak passwords are rejected server-side with `BAD_REQUEST`.

### Email Delivery Fail-Closed in Production

Sources:

- `apps/back/src/lib/email.ts`
- `apps/back/src/lib/auth.ts`

Behavior:

- In production, if SMTP is missing, email sending throws `EMAIL_NOT_CONFIGURED`
- Auth layer maps this to explicit API errors:
  - `emailVerificationDeliveryFailed`
  - `emailResetDeliveryFailed`

This prevents silent failures for verification/reset flows.

### HTTPS Everywhere (App-Level HSTS)

Sources:

- `apps/back/package.json`
- `apps/back/src/main.ts`
- `apps/back/src/app.module.ts`
- `apps/back/src/database/data-source.ts`
- `apps/front/src/app/layout.tsx`
- `apps/front/next.config.ts`

Implemented:

- Added `helmet` dependency to backend.
- Helmet wired in `main.ts` with:
  - HSTS (`Strict-Transport-Security`) in production only:
    - `maxAge: 31536000` (1 year)
    - `includeSubDomains: true`
    - `preload: true`
  - HSTS disabled in non-production so `http://localhost` keeps working.
  - `contentSecurityPolicy: false` (API-only app, no HTML rendering surface).
- Result: in production the app sends explicit HTTPS/HSTS headers; in development it does not force HTTPS.

### DB TLS Verification

Sources:

- `apps/back/src/app.module.ts`
- `apps/back/src/database/data-source.ts`

Implemented:

- Runtime TypeORM (`app.module.ts`):
  - production uses `ssl: { rejectUnauthorized: true }` (already correct).
- Migrations CLI (`data-source.ts`):
  - production now also uses `ssl: { rejectUnauthorized: true }`.
  - This ensures migrations verify the DB server certificate when TLS is enabled.

### Browser Referrer Protection

Sources:

- `apps/front/src/app/layout.tsx`
- `apps/front/next.config.ts`

Implemented:

- Frontend uses `Referrer-Policy: no-referrer` via:
  - Next metadata `referrer: 'no-referrer'`
  - Response header in `next.config.ts`

### Frontend Token/Redirect Leak Mitigations

Sources:

- `apps/front/src/components/auth/ResetPasswordForm.tsx`
- `apps/front/src/app/[lng]/login/page.tsx`
- `apps/front/src/app/layout.tsx`

Implemented:

- Reset token query params are stripped from URL after initial page load
- Login `next` redirect is sanitized (rejects absolute/protocol/unsafe forms)
- Third-party font stylesheet removed from root layout to reduce token leakage surface

## Test Coverage (Current)

Source: `apps/back/src/lib/auth.spec.ts`

Covered with auth-focused tests:

- Brute-force protection config is enabled and strict
- Production requires email verification
- Non-production does not require email verification
- Password complexity hook enforcement across key auth endpoints
- Reset flow wiring (email sender integration point)
- Session revocation setting on password reset
- Verification callback normalization behavior

## Operational Requirements for Production

Before production deployment, ensure these are configured correctly:

- `BETTER_AUTH_SECRET` is strong and managed via secret manager
- `BETTER_AUTH_URL`, `BACK_URL`, `FRONT_URL` match public deployment origins
- `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` are set and valid (if email delivery is required)
- Reverse proxy and TLS termination are configured safely
- Database TLS chain is trusted by runtime environment

## Known Gaps / Residual Risk

- Auth HTTP e2e tests are currently blocked by Jest ESM/CJS incompatibility with Better Auth in `test:e2e`.
- Existing Nest e2e test runner (`apps/back/test/jest-e2e.json`) fails before auth scenarios execute.
- This means runtime endpoint-level regression detection is weaker than desired.

## P1 Hardening Next Steps

### 1) Fix E2E Runner Compatibility

- Make e2e test stack compatible with Better Auth ESM dependency.
- Goal: `pnpm --filter back test:e2e` green in CI.

### 2) Add True HTTP Auth E2E Scenarios

After e2e runner fix, add scenarios for:

- repeated failed sign-ins => `429`
- production sign-in blocked until verification
- reset endpoint invalid token behavior
- session invalidation across two live sessions

### 3) Strengthen Anti-Abuse Beyond Baseline

- Add per-account/email throttling (not only IP-window)
- Add progressive backoff / lockout policy
- Add security alerting for auth abuse patterns

### 4) Add Security Headers Hardening

- Add `helmet` (or equivalent) at backend edge
- Enforce HSTS in production behind HTTPS

### 5) Restrict API Docs in Production

- Disable or protect `/docs` with auth or IP allowlist in production.

### 6) Implement RBAC Enforcement for Admin Surface

- Add backend guards/decorators/policies for admin routes.
- Do not rely on frontend-only role gating.

## Validation Commands

- Backend auth-focused tests:
  - `pnpm --filter back test -- auth.spec.ts`
- Backend typecheck:
  - `pnpm --filter back typecheck`

For full readiness, this should also pass once fixed:

- `pnpm --filter back test:e2e`
