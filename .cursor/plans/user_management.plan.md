---
name: ""
overview: ""
todos: []
isProject: false
---

name: User Management MVP

overview: Implement a feature that allows **assigning roles to users** from the back-office.

This action must be **strictly restricted** to users having one of the following roles:

- `super_admin`
- `admin`

The system must include **standard security validations**, enforced primarily on the backend.

# Functional Scope

## Main capability

Authorized administrators must be able to:

- view the roles assigned to a user
- assign one or more roles to a user
- remove a role from a user
- optionally replace all roles of a user (depending on chosen UI strategy)

## Out of scope (for now)

- direct per-user permissions management
- complex role hierarchy
- conditional delegation logic
- full audit logging if not already implemented elsewhere

---

# Business Rules

## Authorization

Only users with role:

- `super_admin`
- `admin`

can manage user roles.

## Core constraints

- a user can only receive **existing roles**
- backend must prevent **privilege escalation**
- backend must reject **any unauthorized manual request**
- system must prevent:
  - assigning a role to a non-existing user
  - assigning a non-existing role
  - duplicate role assignments
  - removing a role that is not assigned

## Recommended privilege rule (important)

- `admin` can manage standard roles
- only `super_admin` can assign or remove the `super_admin` role

If not already defined, this rule must be introduced now.

---

# UX / Screens

## Recommended location

Add role management inside:

- user details page  
OR
- a dedicated modal / drawer

Example routes:

```
/bo/administration/users/[id]
```

## Expected UI capabilities

- display user identity information
- display current assigned roles
- display available roles
- allow role assignment
- allow role removal
- clearly disable forbidden actions

## UX expectations

- confirmation dialogs for sensitive actions
- clear error messages
- success feedback
- loading states
- empty states

## Design constraints

- mobile-first
- responsive desktop
- full i18n support

---

# Backend Architecture

## Source of truth

Role assignments must be stored in **PostgreSQL**.

## Data model

Use the pivot table:

### `user_roles`

- `id`
- `user_id`
- `role_id`

Constraints:

- unique composite index on `(user_id, role_id)`

---

# API Endpoints

Recommended endpoints:

```
GET    /users/:id/roles
POST   /users/:id/roles
DELETE /users/:id/roles/:roleId
```

Alternative (optional later):

```
PUT /users/:id/roles
```

For V1, prefer **explicit add/remove endpoints**.

---

# Validation & Security

## Frontend validation

Use **Zod** to:

- validate required fields
- prevent invalid payload submission
- improve UX

## Backend validation (mandatory)

Use **Zod or equivalent** to:

- validate payload structure
- validate IDs format
- reject unexpected fields
- enforce business rules

## Mandatory backend checks

Backend must always verify:

- requester is authenticated
- requester has `admin` or `super_admin` role
- target user exists
- target role exists
- action is allowed
- no duplicate assignment
- no removal of non-assigned role
- no unauthorized privilege escalation
- no modification of restricted accounts

## Recommended protective rules

- admin cannot assign `super_admin`
- admin cannot modify a `super_admin` user (optional but recommended)
- system may prevent removing the last `super_admin`
- handle double-click / concurrent submission

---

# Business Logic Flow

## Assign role

1. authenticate requester
2. check authorization
3. load target user
4. load target role
5. enforce business constraints
6. check duplicate
7. create assignment
8. return updated role list

## Remove role

1. authenticate requester
2. check authorization
3. load target user
4. verify role assignment exists
5. enforce removal rules
6. delete assignment
7. return updated role list

---

# Edge Cases

Handle explicitly:

- target user not found
- role not found
- role already assigned
- role not assigned during removal
- admin attempting to assign `super_admin`
- user attempting to change own privileges
- removing last critical role holder
- concurrent requests

---

# Database Tasks

Ensure:

- `user_roles` table exists
- FK → `users`
- FK → `roles`
- unique `(user_id, role_id)`
- proper indexes
- optional audit columns

Create migration if required.

---

# API Contract

## Add role payload

```
{
  "roleId": "uuid"
}
```

## Response

Return:

- target user
- updated roles list
- optional success message

## Error codes

- `401` unauthenticated
- `403` forbidden
- `404` user or role not found
- `409` conflict
- `400` validation error

---

# Frontend Implementation

## Components

- Assigned roles list
- Available roles selector
- Add role action
- Remove role action
- Confirmation dialogs

## UI States

- loading
- empty
- success
- error
- forbidden

## i18n

All texts must be translatable.

---

# Tests

## Backend tests

### Success

- super_admin assigns role
- admin assigns allowed role
- super_admin removes role

### Failure

- unauthenticated request
- unauthorized role
- role not found
- user not found
- duplicate assignment
- removing non-assigned role
- admin assigning super_admin
- manual forged request

## Frontend tests

- roles correctly displayed
- forbidden actions disabled
- Zod validation works
- success/error feedback

---

# Implementation Order

## Phase 1 — Backend

1. validate role model
2. create / verify `user_roles` table
3. implement validation schemas
4. implement service logic
5. create endpoints
6. secure with guards
7. write backend tests

## Phase 2 — Frontend

1. implement UI section
2. connect API calls
3. add Zod validation
4. implement UI states
5. integrate i18n
6. test user flows

## Phase 3 — Hardening

1. validate edge cases
2. verify backend refusals
3. test privilege escalation rules
4. improve UX messaging

---

# Acceptance Criteria

Feature is complete when:

- super_admin can assign/remove roles
- admin can manage allowed roles
- unauthorized users are rejected
- backend enforces all security rules
- frontend validation exists
- UI is responsive
- i18n integrated
- conflicts and duplicates prevented
- critical tests pass

