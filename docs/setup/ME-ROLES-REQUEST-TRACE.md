# `/api/me/roles` End-to-End Trace

This document traces the full runtime path for `GET /api/me/roles`, from frontend call to backend response, including auth token handling and role resolution.

## 1) Frontend trigger

`ProfileContent` calls `useUserRoles(!!session?.user)`.  
When enabled, the hook calls `getCurrentUserRoles()`.

`apps/front/src/lib/use-user-roles.ts`
```ts
getCurrentUserRoles()
  .then((data) => {
    if (!cancelled) setRoles(data)
  })
```

`apps/front/src/services/auth/me-roles.service.ts`
```ts
export async function getCurrentUserRoles(): Promise<string[]> {
  const data = await getApiJson<MeRolesResponse>('me/roles')
  return data.roles ?? []
}
```

## 2) URL construction (frontend)

`getApiJson('me/roles')` resolves URL through `resolveAxiosUrl()`:
- absolute preferred: `NEXT_PUBLIC_API_URL + /api/me/roles`
- fallback: relative `/api/me/roles`

`apps/front/src/services/http/api-url.ts`
```ts
export function buildApiPath(path: string): string {
  return `/api/${path.replace(/^\/+/, '')}`
}

export function buildAbsoluteApiUrl(path: string): string | null {
  const base = resolveApiBaseUrl()
  if (!base) return null
  return `${base}/api/${path.replace(/^\/+/, '')}`
}
```

`apps/front/src/services/http/http-client.ts`
```ts
function resolveAxiosUrl(path: string): string {
  return buildAbsoluteApiUrl(path) ?? buildApiPath(path)
}

export async function getApiJson<T>(path: string): Promise<T> {
  const response = await apiAxios.get<T>(resolveAxiosUrl(path))
  return response.data
}
```

## 3) Bearer token injection (frontend)

Axios interceptor fetches Better Auth session and adds `Authorization: Bearer <session.token>`.

`apps/front/src/lib/axios.ts`
```ts
apiAxios.interceptors.request.use(async (config) => {
  const session = await getSession()
  if (session?.session?.token) {
    config.headers['Authorization'] = `Bearer ${session.session.token}`
  }
  return config
})
```

Axios base URL is API domain:
```ts
baseURL: env.NEXT_PUBLIC_API_URL
```

## 4) Request arrives at backend

Expected request:
- URL: `https://api-.../api/me/roles`
- Headers: `Authorization: Bearer ...`
- Cookie may or may not include Better Auth session cookie (cross-domain behavior varies)

Routes are under `/api` due to global prefix:

`apps/back/src/app-setup.ts`
```ts
app.setGlobalPrefix('api')
```

So Nest route `@Controller('me') @Get('roles')` maps to `/api/me/roles`.

## 5) Guard chain

`MeController` is protected by `SessionAuthGuard`.

`apps/back/src/resources/auth/me.controller.ts`
```ts
@Controller('me')
@UseGuards(SessionAuthGuard)
export class MeController {
  @Get('roles')
  async getMyRoles(@CurrentUser() user: { id: string } | null) { ... }
}
```

`apps/back/src/resources/auth/guards/session-auth.guard.ts`
```ts
const authUser = await this.sessionAuthService.authenticateRequest(request)
if (!authUser) {
  throw new UnauthorizedException('Authentication required')
}
request.authUser = authUser
```

## 6) Session resolution logic (backend)

`SessionAuthService.authenticateRequest(req)`:

1. Extract token from `Authorization: Bearer ...`.
2. Check in-memory cache first.
3. Build `Headers` from Express request headers.
4. Call Better Auth `getSession({ headers })` (Bearer plugin handles Authorization header).
5. If session resolves: map auth user UUID -> public `user_id` and cache.
6. If session does not resolve: return `null` and guard answers `401`.

`apps/back/src/resources/auth/services/session-auth.service.ts`
```ts
const sessionToken = this.extractSessionToken(req)
...
const session = await getSession({ headers })
if (session?.user?.id && session?.session?.token) {
  return this.buildAndCacheUser(...)
}
```

## 7) Role computation

Once authenticated, controller calls RBAC snapshot service:

`apps/back/src/resources/auth/me.controller.ts`
```ts
const { payload } = await this.rbacSnapshotService.getOrIssueSnapshot(user.id)
return { roles: payload.roles, roleLevel: payload.roleLevel ?? 0 }
```

`RbacSnapshotService` reads:
- `user_roles`
- `roles` (including `level`)
- `role_permissions` + `permissions`

and issues a short-lived in-memory/JWT snapshot.

## 8) Response shape

Success:
```json
{
  "roles": ["super_admin"],
  "roleLevel": 10
}
```

Unauthorized:
```json
{
  "message": "Authentication required",
  "error": "Unauthorized",
  "statusCode": 401
}
```

## 9) Fast debug checklist

For a failing call:
1. Confirm request URL is API domain: `https://api-.../api/me/roles`.
2. Confirm `Authorization: Bearer ...` is present.
3. Confirm token exists and is not expired in `"<schema>"."session"`.
4. Confirm `DATABASE_SCHEMA` points to the schema containing Better Auth tables.
5. Confirm CORS allows frontend origin and `Authorization` header.

## 10) Current architecture contract

- Protected business APIs are Bearer-first.
- Better Auth routes remain under `/api/auth/*`.
- Backend uses Better Auth bearer plugin as the reference transport for protected API requests.
