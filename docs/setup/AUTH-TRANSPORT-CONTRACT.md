# Auth Transport Contract (Front <-> Back)

This document is the source of truth for authentication transport in Preview/Develop/Production.

## Goal

Use one stable and predictable model so protected endpoints do not depend on cookie forwarding through frontend rewrites.

## Contract

- **Protected API endpoints** (`/api/me/*`, `/api/admin/*`, `/api/permission-health`, etc.) use **Bearer-first** auth.
- Frontend sends requests directly to `NEXT_PUBLIC_API_URL` (API domain), not via frontend rewrite as primary path.
- Frontend attaches `Authorization: Bearer <token>` from Better Auth Bearer plugin token storage.
- Backend resolves auth through Better Auth `getSession()` with Bearer plugin enabled.

## Endpoint categories

- **Auth endpoints** (`/api/auth/*`): handled by Better Auth.
  - Cookie/session semantics are owned by Better Auth.
- **Business protected endpoints** (`/api/me/*`, `/api/admin/*`, etc.):
  - Must work with Bearer token independently of browser cookie transport.

## Why this model

- Front and API often run on different domains in Vercel (frontend vs API subdomain).
- Cookie forwarding across rewrite/proxy can be inconsistent depending on browser/protection/proxy path.
- Bearer-first removes that ambiguity for protected API calls.

## Implementation notes (current codebase)

- Front:
  - `apps/front/src/lib/axios.ts`: Axios baseURL points to `NEXT_PUBLIC_API_URL`.
  - `apps/front/src/services/http/http-client.ts`: API helpers resolve absolute API URL first.
  - `Authorization` header is attached from Better Auth bearer token storage.
  - `apps/front/src/lib/auth-client.ts` stores `set-auth-token` into localStorage and configures `fetchOptions.auth` as `Bearer`.
- Back:
  - `apps/back/src/lib/auth.ts` enables Better Auth bearer plugin (`bearer()`).
  - `SessionAuthService` resolves session via Better Auth `getSession({ headers })` using Bearer header.

## Security requirements

- HTTPS everywhere.
- Session token must be opaque and high entropy (Better Auth default).
- Token validation is delegated to Better Auth bearer plugin/session resolution.
- Session revocation must delete/invalidate DB session row.
- Never log full tokens in plaintext.

## Operational checks

When debugging `401`:

1. Browser request URL is API domain (`https://api-.../api/...`), not frontend domain rewrite.
2. `Authorization: Bearer ...` is present on protected endpoint request.
3. Backend logs show auth resolution succeeded and request reached RBAC.
4. `DATABASE_SCHEMA` points to the schema containing Better Auth tables.

## Non-goals

- Do not rely on frontend rewrite cookie forwarding as the primary auth mechanism for protected API endpoints.
- Do not mix multiple auth transports for the same endpoint family unless explicitly documented.
