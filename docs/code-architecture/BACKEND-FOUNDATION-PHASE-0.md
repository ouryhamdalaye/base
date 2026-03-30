# Backend foundation (Phase 0)

This note defines the baseline backend architecture for the **Base template**
(Better Auth + Supabase Postgres only + RBAC).

## Bounded contexts (module map)

- `auth`: authentication/session integration and role checks
- `users`: platform users and profile data
- `admin`: admin-only actions and management endpoints
- `jobs`: async jobs, retries, idempotency, audit trail (optional)
- `integrations`: external systems (optional)

Current module entry files are scaffolded under
`apps/back/src/resources/<domain>/<domain>.module.ts`.

## Folder structure convention (NestJS)

Resource-first structure:

- `apps/back/src/resources/<domain>/` for feature modules
- `apps/back/src/common/` for shared infra (filters, guards, interceptors, etc.)
- `apps/back/src/database/` for TypeORM data-source and migrations
- `apps/back/src/resources/app/` for app-level boot/config concerns

When a domain grows, prefer:

- `<domain>.module.ts`
- `controllers/`
- `services/`
- `dto/`
- `entities/`
- `repositories/` (only when needed)

## Naming conventions

- Files: `kebab-case`
- Classes/interfaces/enums: `PascalCase`
- Variables/functions: `camelCase`
- DTO classes: `*Dto` suffix
- Entities: singular (`User`, `Registration`, `ReportCard`)
- Controllers: `*.controller.ts`, Services: `*.service.ts`

## API response format

Use envelope responses for business endpoints:

- Success: `{ ok: true, data: ... }`
- Expected client error: `{ ok: false, error: { code, message, field? } }`

Notes:

- Keep error `code` stable for frontend behavior.
- Keep `message` user-safe and translatable at UI layer.

## Error handling strategy

- Validation errors: 400/422 with stable field-level payload when applicable
- Not found: 404
- Conflict: 409
- Unexpected failures: 500 with internal logging
- Prefer domain-specific exceptions over generic `Error`

## DTO validation strategy

- DTOs must be classes (not type aliases/interfaces for controller contracts)
- Use explicit DTOs for all controller inputs/outputs
- Validate at boundary layer before entering business services
- Keep normalization logic in services, not controllers

## Logging format strategy

- Default to structured key-value logs (context, action, id, status, duration)
- Include correlation identifiers where available (request/job id)
- Never log secrets or tokens
- Log external calls (if any) with latency + outcome

