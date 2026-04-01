# Auth and RBAC Guide

This document explains how authentication and RBAC work in this repository, and how to reuse the pattern for each new module/resource.

## Overview

The backend uses two layers:

1. **Authentication**: Better Auth session validation
2. **Authorization (RBAC)**: roles + permissions + scopes

Core files:

- `apps/back/src/resources/auth/guards/session-auth.guard.ts`
- `apps/back/src/resources/auth/guards/rbac.guard.ts`
- `apps/back/src/resources/auth/services/session-auth.service.ts`
- `apps/back/src/resources/auth/services/rbac-snapshot.service.ts`
- `apps/back/src/resources/auth/decorators/permissions.decorator.ts`
- `apps/back/src/resources/auth/decorators/roles.decorator.ts`

## Authentication flow

- `SessionAuthGuard` validates the incoming session/token and attaches `authUser` to the request.
- If authentication fails, it throws `UnauthorizedException`.
- Protected handlers must use `SessionAuthGuard`.

## RBAC flow

- `RbacGuard` reads metadata from decorators (`RequirePermissions`, `RequireRoles`).
- It loads a signed RBAC snapshot from `RbacSnapshotService`.
- It checks:
  - role requirements (`RequireRoles`)
  - permission + scope requirements (`RequirePermissions`)
- If authorization fails, it throws `ForbiddenException`.

## Super admin behavior

Global access is granted by RBAC permission code `system.all`.

- `RbacSnapshotService` short-circuits checks when `system.all` is present.
- `super_admin` receives `system.all` via migration:
  - `apps/back/src/database/migrations/1775043363668-AddSystemAllPermissionForSuperAdmin.ts`

That means super admins do not need explicit per-module permission assignments.

## For each new resource or module

Define and seed your permission codes for that module, typically:

- `module.read`
- `module.create`
- `module.update`
- `module.delete`

## Example files (module-level wrapper pattern)

Create module-specific wrappers so usage stays clean and consistent:

- `my-module/my-module.constants.ts`
- `my-module/my-module.decorator.ts`
- `my-module/my-module.guard.ts`

You can build these wrappers on top of shared auth decorators/guards:

- `RequirePermissions`
- `SessionAuthGuard`
- `RbacGuard`

## How to use (recommended pattern)

Import your module/resource in your app/module. The guard can be provided by the module itself.

Use a module decorator on controller handlers:

```ts
@RequireModulePermission('read')
@Get('list')
listSomething() { /* ... */ }

@RequireModulePermission('update', 'all')
@Patch('list/:id')
updateSomething() { /* ... */ }
```

The decorator should apply:

- `SessionAuthGuard` (authentication)
- `ModulePermissionsGuard` (permission check, usually wraps/uses `RbacGuard`)

Default scope is commonly set to `site` in module-specific wrappers if omitted.

## Scope behavior

Common convention:

- `own`: least permissive
- `site`
- `all`: most permissive

A user granted a higher scope should satisfy lower-scope requirements.

## Reuse in another app

If another app imports your module, permission checks remain consistent because the module ships its own decorator + guard.

You only need RBAC data (`permissions`, `role_permissions`) for those permission codes in the database.

## Existing shared decorators

Current shared decorators in this repo:

- `RequirePermissions(...requirements)` in `permissions.decorator.ts`
- `RequireRoles(...roles)` in `roles.decorator.ts`

Direct usage example:

```ts
@UseGuards(SessionAuthGuard, RbacGuard)
@RequirePermissions({ code: 'users.read', scope: 'site' })
@Get()
listUsers() { /* ... */ }
```
