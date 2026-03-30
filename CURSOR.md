# Cursor rules – Base App

## User identifiers in APIs

**Principle:**

- **`userId`** is the public user id (integer). It is the only user identifier exposed in APIs, URLs, and frontend. Use it in DTOs, responses, and navigation (e.g. `/bo/administration/users/42`).
- **`id`** is the backend auth UUID. It is used only inside the backend (DB, auth, resolution). Never expose it in API responses, DTOs, or any client-facing payloads.

The backend resolves `userId` to the internal `id` (uuid) when needed (e.g. in `/admin/users/:id/roles` where `:id` can be the public userId). Do not introduce a separate “public” name in the API surface (e.g. avoid `publicUserId`), so the existence of an internal id is not hinted to clients.
