---
name: ""
overview: ""
todos: []
isProject: false
---

## Prompt for Claude — Migrate protected API auth to Better Auth Bearer plugin

We need to refactor the authentication transport for protected API routes.

### Context

Current state:

* Frontend: Next.js

* Backend: NestJS

* Better Auth already handles signup / login / getSession correctly

* Custom RBAC logic exists on top of Better Auth

* Protected endpoint `/api/me/roles` is unstable:

  * sometimes `401 Unauthorized`

  * sometimes `502 Bad Gateway`

* Direct browser access to `https://api-.../api/me/roles` works when the user is logged in

* Frontend Axios calls fail more often because auth transport is inconsistent

* Current backend tries to bridge `Authorization: Bearer ...` into a fake Better Auth session cookie before calling `getSession()`

* This bridge must be removed in favor of a proper Better Auth Bearer plugin implementation

### Goal

Adopt the **Better Auth Bearer plugin** as the long-term authentication transport for protected API routes.

We want:

* a clean and official bearer-based flow

* no manual cookie injection fallback

* no fragile auth bridge logic

* a consistent auth transport between frontend and backend

* protected routes such as `/api/me/roles` to authenticate through the bearer mechanism only

---

# Required implementation plan

## 1. Add temporary auth diagnostics endpoints

Add two temporary endpoints on the backend:

### `GET /api/auth-health`

Purpose:

* verify whether the request reaches the API with expected auth transport

* help diagnose bearer / cookie / header propagation

* protected or unprotected is up to implementation, but it should expose enough information to debug transport safely in preprod only

### `GET /api/debug-auth`

Purpose:

* quick debug endpoint to validate authenticated resolution

* should use the same auth mechanism / guard as protected routes such as `/api/me/roles`

Both endpoints must return the following temporary debug payload:

```ts

{

  hasAuthHeader: Boolean(req.headers.authorization),

  authPrefix: req.headers.authorization?.slice(0, 20),

  hasCookieHeader: Boolean(req.headers.cookie),

  cookieNames: extractCookieNames(req.headers.cookie),

  origin: req.headers.origin,

  host: [req.headers.host](http://req.headers.host),

}

```

Please add a small helper:

```ts

function extractCookieNames(cookieHeader?: string): string[] {

  if (!cookieHeader) return []

  return cookieHeader

    .split(';')

    .map((part) => part.trim().split('=')[0])

    .filter(Boolean)

}

```

Important:

* keep these endpoints temporary

* make the code easy to remove later (ex : add TODO : to remove)

* clearly isolate temporary debug code with comments

---

## 2. Introduce Better Auth Bearer plugin properly

Refactor auth transport so protected API requests rely on the Better Auth Bearer plugin instead of cookie bridging.

### Requirements

* configure Better Auth Bearer plugin on the auth side

* ensure frontend can obtain and send the proper bearer token

* ensure backend validates requests using official Better Auth bearer flow

* stop relying on manually injecting `better-auth.session_token` into request cookies

* remove the current “Bearer -> cookie -> getSession()” workaround

### Important

Do not keep two competing transport mechanisms for the same protected API flow.

For protected API routes, bearer auth must become the reference transport.

---

## 3. Refactor frontend HTTP client

Current frontend behavior:

* Axios interceptor calls `getSession()`

* extracts `session.session.token`

* injects `Authorization: Bearer ...`

This must be reviewed and aligned with the Better Auth Bearer plugin flow.

### Expected outcome

* frontend sends the correct official bearer token

* auth header is attached consistently on protected API requests

* no reliance on Better Auth session cookie for these protected cross-domain API calls

* keep implementation clean and explicit

### Also review

* whether `withCredentials` is still needed for these API calls

* whether any cookie-specific assumptions can now be removed from the API client

---

## 4. Refactor backend auth resolution

Current backend flow is too complex:

* extract bearer from `Authorization`

* if no cookie, inject fake session cookie

* call Better Auth `getSession({ headers })`

* fallback to direct SQL query on session table

* cache user

This must be simplified.

### Target backend behavior

* resolve authentication using the official Better Auth bearer mechanism

* use a single clear auth path for protected API routes

* remove cookie injection logic

* remove any workaround whose only purpose was to emulate Better Auth cookie-based session resolution

* keep only the minimum safe fallback if absolutely necessary, but do not preserve complexity unless justified

### Guard / service expectations

* `SessionAuthGuard` and/or `SessionAuthService` may need to be renamed if they no longer represent cookie sessions

* consider renaming to something more generic like `ApiAuthGuard` or `RequestAuthGuard`

* keep the auth abstraction clean for future protected endpoints

---

## 5. Validate `/api/me/roles`

Once the bearer refactor is done:

* `/api/me/roles` must authenticate reliably

* it must return the RBAC payload without depending on browser cookie behavior

* it must work through the frontend Axios client consistently

Expected success response:

```json

{

  "roles": ["super_admin"],

  "roleLevel": 10

}

```

Expected unauthorized response:

```json

{

  "message": "Authentication required",

  "error": "Unauthorized",

  "statusCode": 401

}

```

---

## 6. Logging and diagnostics

Add temporary structured logs around auth resolution.

At minimum log:

* presence of authorization header

* first characters of auth header

* presence of cookie header

* cookie names

* origin

* host

* whether bearer auth resolution succeeded or failed

* whether the request reached RBAC logic or failed before that

Do not log full sensitive tokens.

Only log short safe prefixes.

---

## 7. Keep RBAC logic unchanged unless necessary

Important:

* RBAC is probably not the root cause

* avoid rewriting `RbacSnapshotService`, `user_roles`, `roles`, `permissions`, etc. unless required

* focus on auth transport and request authentication

* `/api/me/roles` should continue to use the existing RBAC snapshot service once auth succeeds

---

## 8. Cleanup goals

After the refactor:

* no more manual cookie injection from bearer

* no more ambiguous auth transport for protected API routes

* bearer is the standard transport for frontend -> backend protected API calls

* auth code is easier to reason about

* `/api/auth-health` and `/api/debug-auth` remain temporary and removable

---

## 9. Deliverables expected

Please implement the refactor and provide:

1. summary of what was changed

2. list of files modified

3. any env/config changes needed

4. whether frontend token retrieval changed

5. whether backend guard/service naming changed

6. what temporary debug code was added

7. what old workaround code was removed

8. any follow-up cleanup I should do later once stable

---

## 10. Constraints

* keep the implementation safe and explicit

* prefer long-term maintainability over short-term hacks

* do not leave old auth workaround code active if the bearer plugin replaces it

* if a fallback is absolutely necessary, explain why

* do not rewrite unrelated modules

---

## Additional note

The current issue likely comes from auth transport inconsistency, not from the RBAC feature itself.

Please treat this as an **authentication transport refactor**, not as a roles feature rewrite.