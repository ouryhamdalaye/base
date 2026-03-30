# Back app – TypeScript path mapping

This document explains how imports like `resources/app/env.schema` and `common/...` are resolved in the back app. The import is resolved by **TypeScript path mapping** in the back app’s `tsconfig.json`. Nothing else is required at runtime for the built app because Nest’s build turns those paths into relative requires.

---

## 1. What is the “hook”: TypeScript path mapping

In `apps/back/tsconfig.json`:

```json
"baseUrl": "./",
"outDir": "./dist",

"paths": { "*": ["./src/*"] },
```

So:

- **baseUrl** is the back app root (`apps/back/`).
- **paths** `"*": ["./src/*"]` means: any non-relative import is looked up under `./src/`.

Therefore:

- `resources/app/env.schema` is resolved to **`./src/resources/app/env.schema`** (i.e. `apps/back/src/resources/app/env.schema.ts`).

The “hook” that lets you write `resources/...` instead of `../../..` is this **paths** + **baseUrl** configuration. The same applies to `common/...`: it maps to `./src/common/...`.

---

## 2. Who uses it

| Consumer | Behavior |
|----------|----------|
| **Editor / type-checking** | TypeScript and the IDE use `tsconfig.json`, so they resolve `resources/app/env.schema` and `common/...` correctly. |
| **Build** | Nest CLI runs the TypeScript compiler with this tsconfig. The compiler resolves those path aliases and emits **relative** `require(...)` in `dist/`, e.g. `require("./resources/app/app.module")`. So there is no path alias at runtime for the built app. |
| **Scripts (ts-node)** | For one-off scripts you have `"run-ts": "ts-node -r tsconfig-paths/register"`. That makes Node understand the same path mappings at runtime when running `.ts` files. |

---

## 3. Summary

| Layer | What handles `resources/...` / `common/...` |
|-------|---------------------------------------------|
| **Resolution** | **tsconfig.json** `paths: { "*": ["./src/*"] }` and `baseUrl: "./"`. |
| **Build** | Nest/tsc uses that tsconfig and rewrites aliases to relative paths in `dist/`. |
| **Scripts** | `tsconfig-paths/register` when using `pnpm run-ts` (ts-node). |

So: the “hook” that retrieves `resources` (and `common`) instead of `../../..` is **TypeScript path mapping** in `apps/back/tsconfig.json`; no separate runtime “hook” is needed for the compiled backend.
