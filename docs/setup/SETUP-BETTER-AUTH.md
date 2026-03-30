# Better Auth setup (Base template)

This document describes how **Better Auth** is integrated in the project: backend (NestJS), frontend (Next.js), database schema, cookies, rate limiting, and how to run or extend it.

---

## 1. Overview

- **What**: [Better Auth](https://www.better-auth.com/) is used for authentication (email/password, session management). It is **self-hosted**: no external auth SaaS; the backend and your Postgres hold everything.
- **Session model**: **Stateful session cookies** (sessions stored in the `base.session` table by default; cookie holds an opaque session token). Not JWT stateless.
- **Where**: Auth API runs on the **backend** (NestJS). The **frontend** (Next.js) calls it via the auth client; in local dev the frontend proxies `/api/*` to the backend.
- **Current production contract**: see `docs/setup/AUTH-TRANSPORT-CONTRACT.md` for the canonical browser-to-API auth flow (Bearer-first for protected API endpoints).

---

## 2. Backend setup

### 2.1 Auth instance (`apps/back/src/lib/auth.ts`)

The single Better Auth instance is created with:

- **baseURL**: Backend base URL (`BETTER_AUTH_URL`).
- **secret**: `BETTER_AUTH_SECRET` (min 32 chars, e.g. `openssl rand -base64 32`).
- **trustedOrigins**: Allowed origins for CORS/origin checks (from `FRONT_URL`, comma-separated list supported).
- **database**: Postgres via `pg.Pool`, with `search_path` set to `DATABASE_SCHEMA` (default `base`) so Better Auth tables live in that schema.
- **emailVerification**: `sendOnSignUp: true`; `sendVerificationEmail` uses `apps/back/src/lib/email.ts` (SMTP; logs in dev when SMTP is missing; fail-closed in production if email delivery is required).
- **emailAndPassword**: Enabled; `requireEmailVerification` only in production; `minPasswordLength: 8`, `maxPasswordLength: 128`; `sendResetPassword` for forgot-password emails; `revokeSessionsOnPasswordReset: true`.
- **advanced.cookies**: Explicit `secure`, `httpOnly`, `sameSite: 'lax'`; `secure` and `useSecureCookies` only in production so local HTTP still works.
- **rateLimit**: 5 requests per 60 seconds per IP (`window: 60`, `max: 5`), enabled in all envs.

### 2.2 NestJS integration

- **Body parser**: In `apps/back/src/main.ts`, the app is created with `bodyParser: false` so Better Auth can handle the raw request body.
- **Auth routes**: The Better Auth handler is mounted via `@thallesp/nestjs-better-auth`: `BetterAuthModule.forRoot({ auth })` in `apps/back/src/app.module.ts`. Routes live under `/api/auth/*` (e.g. `/api/auth/sign-up/email`, `/api/auth/sign-in/email`, `/api/auth/get-session`).
- **CORS**: In `main.ts`, `app.enableCors()` is configured with `origin: FRONT_URL`, `credentials: true`, and appropriate methods/headers so the frontend (different port or domain) can call the API and send cookies.

### 2.3 Environment variables (backend)

In `apps/back/.env` (see also `apps/back/.env.example` and `apps/back/src/resources/app/env.schema.ts`):

| Variable | Description |
|----------|-------------|
| `BETTER_AUTH_URL` | Base URL of the backend (e.g. `http://127.0.0.1:3009`). Must match how the frontend calls the API. |
| `BETTER_AUTH_SECRET` | Secret for signing/encryption (min 32 chars). Generate with e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. |
| `FRONT_URL` | Allowed frontend origin for CORS and Better Auth `trustedOrigins` (e.g. `http://localhost:3019`). Comma-separated for multiple origins. |
| `DATABASE_URL` | Postgres connection string (Better Auth stores `user`, `session`, `account`, `verification` in the schema below). |
| `DATABASE_SCHEMA` | Schema for app and Better Auth tables (default `base`). |
| `APP_ENV` | `production` enables secure cookies and useSecureCookies; other values keep cookies usable over HTTP in dev. |

---

## 3. Database schema and migrations

- Better Auth tables (`user`, `session`, `account`, `verification`) live in the **same schema** as the rest of the app (default `base`), as configured in `auth.ts` and in the TypeORM migration.
- **Migrations**: Schema is applied via **TypeORM**, not the Better Auth CLI, so all changes are tracked in `typeorm_migrations` and safe for CI/CD.
  - Initial Better Auth schema: `apps/back/src/database/migrations/*BetterAuthSchema*.ts`. It creates the four tables (with explicit schema qualification) and indexes.
  - To apply: from repo root run `pnpm db:migrate` (or `pnpm --filter back migration:run`).
- **Do not** run `pnpm auth:migrate` in CI; use `pnpm db:migrate` only. For future Better Auth schema changes: run `pnpm auth:generate` (in `apps/back`), then add a new TypeORM migration from the generated SQL in `better-auth_migrations/`.

See also `apps/back/README.md` (Database migrations section).

---

## 4. Frontend setup

### 4.1 Auth client (`apps/front/src/lib/auth-client.ts`)

- `createAuthClient` from `better-auth/react` with `baseURL: process.env.NEXT_PUBLIC_API_URL`.
- The client is used for `signIn.email`, `signUp.email`, `signOut`, `getSession`, `useSession`, etc.

### 4.2 Auth API layer (`apps/front/src/features/auth/`)

- **Types**: `LoginPayload`, `SignUpPayload`, `PasswordPayload` in `types.ts`.
- **Services**: `auth.api.ts` wraps the auth client: `login`, `logout`, `signUp`, `getSession`, `requestPasswordReset`, `resetPassword`, `changePassword`.
- **Barrel**: `@/features/auth` exports types and these functions. Other code (e.g. axios interceptor) uses `getSession()` to attach the session token to API requests if desired.

### 4.5 Signup and password flows

- **Signup** (`/[lng]/signup`): Double password field (password + confirm); client-side **password policy** (min 8, max 128, uppercase, lowercase, number, special char) via `@/lib/auth/password-policy.ts`. Same policy is used on reset-password form.
- **Email verification**: Sent on signup (see backend `emailVerification.sendOnSignUp`). In production, login can require verified email (`requireEmailVerification: true`). Replace `apps/back/src/lib/email.ts` with a real sender (Resend, Nodemailer, etc.) for production.
- **Forgot password** (`/[lng]/forgot-password`): User enters email; `requestPasswordReset(email)` sends a reset link. Link goes to `/reset-password?token=...`.
- **Reset password** (`/reset-password`): Page reads `token` (and `error`) from query; form with new password + confirm and policy validation; `resetPassword(token, newPassword)` then redirect to login.
- **Change password** (when logged in): `changePassword({ currentPassword, newPassword }, revokeOtherSessions)`. Use `revokeOtherSessions: true` to log out all other devices.

### 4.3 API proxy and base URL

- Next.js **rewrites** `/api/:path*` to `NEXT_PUBLIC_API_URL/:path*`, so the browser calls the same origin (e.g. `http://localhost:3019/api/...`) and Next proxies to the backend.
- Use **`127.0.0.1`** for the backend in dev (e.g. `NEXT_PUBLIC_API_URL=http://127.0.0.1:3009`) to avoid IPv6 (`::1`) connection refused when proxying.

### 4.4 Route protection (proxy)

- Next.js **proxy** (`apps/front/src/proxy.ts`) runs on all pathnames except static/api assets (see `config.matcher`).
- For paths containing `/dashboard` or `/onboarding`, it checks for a session cookie (`getSessionCookie` from `better-auth/cookies`). If missing, it redirects to `/{lng}/login?next=...`.
- Static asset paths (e.g. `logos`) are excluded from the proxy so image requests are not rewritten.

---

## 5. Cookies

- **Names**: Better Auth uses prefixed cookies (e.g. `better-auth.session_token`, plus `session_data`, `dont_remember` if used).
- **Attributes** (configured in `auth.ts`):
  - **secure**: `true` only when `APP_ENV === 'production'` (so local HTTP works).
  - **httpOnly**: `true` everywhere.
  - **sameSite**: `'lax'` (works for same-site and typical cross-origin dev setup).
- **Domain**: Set by the backend (response `Set-Cookie`). In local dev, frontend and backend are different origins (e.g. 3019 vs 3009); the session cookie is set by the backend origin. For the proxy setup, the browser sends the cookie to the frontend origin and Next forwards the request (with that cookie) to the backend.

---

## 6. Password policy

- **Backend**: Better Auth `minPasswordLength: 8`, `maxPasswordLength: 128` (enforced on sign-up and reset).
- **Frontend**: `apps/front/src/lib/auth/password-policy.ts` defines the same bounds plus complexity: at least one uppercase, one lowercase, one number, one special character. Used on signup and reset-password forms. Adjust `PASSWORD_POLICY` there to change rules.

---

## 7. Session revocation strategy

- **Current session**: `signOut()` (or `logout()` from `@/features/auth`) invalidates only the current session cookie; the row in `session` is removed or marked invalid.
- **All other sessions**: When the user changes password, call `changePassword(..., revokeOtherSessions: true)`. Better Auth then invalidates all other sessions for that user (recommended after password change).
- **On password reset**: Backend has `revokeSessionsOnPasswordReset: true`, so after a successful reset-password flow all existing sessions for that user are revoked; they must log in again with the new password.
- **Revoke all from UI**: Expose “Log out all devices” (or “Change password and log out elsewhere”) by calling `changePassword({ currentPassword, newPassword }, true)` with a temporary or the same password, or add a dedicated “revoke all sessions” endpoint if Better Auth exposes it (e.g. `revokeSessions()` on the client). For now, “change password with revokeOtherSessions: true” covers the main security case.

---

## 8. Rate limiting

- **Global**: 5 requests per 60 seconds per IP (`rateLimit.window: 60`, `rateLimit.max: 5`), enabled in all environments.
- Better Auth also applies stricter built-in rules for some paths (e.g. `/sign-in/email`).
- When exceeded, the API returns **429** and an **`X-Retry-After`** header.

---

## 9. Troubleshooting

| Issue | What to check |
|-------|----------------|
| **Invalid origin** | Ensure `FRONT_URL` in backend `.env` matches the frontend origin (e.g. `http://localhost:3019`). It is used for CORS and `trustedOrigins`. |
| **CORS blocked** | Backend `main.ts` must call `app.enableCors()` with `origin: FRONT_URL` and `credentials: true`. Restart the backend after changing `.env`. |
| **ECONNREFUSED ::1:3009** | Frontend proxy target: set `NEXT_PUBLIC_API_URL=http://127.0.0.1:3009` (not `localhost`) so the proxy uses IPv4. |
| **Session cookie not sent** | Same-origin vs cross-origin: in dev, cookie is set by backend origin; browser sends it on requests to that origin. With proxy, the request from browser to frontend then to backend must forward the cookie (Next.js rewrite does). Ensure `credentials: 'include'` or equivalent if calling the backend directly from the client. |
| **Tables not in `base` schema** | Run TypeORM migrations (`pnpm db:migrate`); the Better Auth migration explicitly uses the schema from `DataSource` / `DATABASE_SCHEMA`. |
| **429 rate limit** | 5 requests per minute per IP. Ease in dev by increasing `rateLimit.max` or disabling with `enabled: false` in dev only. |

---

## 10. References

- [Better Auth docs](https://www.better-auth.com/docs)
- [NestJS integration](https://www.better-auth.com/docs/integrations/nestjs)
- [Next.js integration](https://www.better-auth.com/docs/integrations/next)
- Backend migrations: `apps/back/README.md` (Database migrations)
- Project overview: `CLAUDE.md` (Auth section)
