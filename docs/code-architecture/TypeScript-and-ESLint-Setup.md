# TypeScript and ESLint setup

This document describes the shared TypeScript and ESLint configuration: where each file lives and what it is for.

See also: [Back-TypeScript-Path-Mapping.md](./Back-TypeScript-Path-Mapping.md) for how path aliases like `common/...` work in the back app.

---

## 1. TypeScript

### 1.1 Shared config package: `packages/typescript-config/`

| File | Purpose |
|------|--------|
| **package.json** | Defines the workspace package `@base/typescript-config`. No `exports` (configs are referenced by path, e.g. `@base/typescript-config/base.json`). |
| **base.json** | Base TypeScript options for the monorepo: `target: ES2022`, `module: NodeNext`, `moduleResolution: NodeNext`, `strict: true`, `lib: ["es2022", "DOM", "DOM.Iterable"]`, declaration maps, `noUncheckedIndexedAccess`, etc. Intended to be extended by app-specific configs. |
| **nestjs.json** | Extends `base.json`. Adds NestJS-oriented options: `experimentalDecorators`, `emitDecoratorMetadata`, `allowSyntheticDefaultImports`, `noImplicitAny: false`, `strictNullChecks: true`, and other tweaks. Used by the back app. |
| **nextjs.json** | Extends `base.json`. Adds Next.js-oriented options: `plugins: [{ "name": "next" }]`, `module: ESNext`, `moduleResolution: Bundler`, `allowJs`, `jsx: preserve`, `noEmit: true`. Can be used by the front app if it switches to the shared config. |

### 1.2 Back app: `apps/back/`

| File | Purpose |
|------|--------|
| **tsconfig.json** | Extends `@base/typescript-config/nestjs.json`. Overrides/adds: `target: ES2022`, `downlevelIteration: true` (for Set/iterator spread), `baseUrl`, `outDir`, `paths: { "*": ["./src/*"] }` (path mapping for `common/...`, etc.), strict and Sentry-related options. |
| **tsconfig.build.json** | Extends `./tsconfig.json`. Used by Nest CLI for production build; typically narrows `include`/`exclude` (e.g. only `src`). |

### 1.3 Front app: `apps/front/`

| File | Purpose |
|------|--------|
| **tsconfig.json** | Standalone config (does not extend the shared package): `target: ES2017`, Next.js plugin, `paths: { "@/*": ["./src/*"] }`, `moduleResolution: bundler`. Can later be refactored to extend `@base/typescript-config/nextjs.json` if desired. |

---

## 2. ESLint

### 2.1 Shared config package: `packages/eslint-config/`

| File | Purpose |
|------|--------|
| **package.json** | Defines `@base/eslint-config`. Exports: `./base`, `./base-for-next`, `./nest`, `./next-js`, `./plugin`, `./prettier-base`. For `base` and `plugin`, exports include `types` so consumers get TypeScript types. Holds all ESLint plugins and configs as devDependencies; peer dependency `eslint ^9`. No-op `build` script for Turbo. |
| **base.mjs** | Shared base ESLint flat config: TypeScript (recommended), Prettier, Turbo, Jest, import order, unused-imports, and common rule overrides. Uses `FlatCompat` to adapt legacy `extends`/`plugins` to flat config. Consumed by back (and optionally by nest/next presets). |
| **base.d.ts** | Type declarations for `base.mjs`: exports `config: Linter.Config[]`. Allows `// @ts-check` and IDE type-checking when importing `@base/eslint-config/base`. |
| **plugin.mjs** | Custom ESLint plugin: registers the `@base` plugin namespace and its rules (e.g. `require-id-in-typeorm-update`). Used by the back app. |
| **plugin.d.ts** | Type declarations for `plugin.mjs`: default export typed as `ESLint.Plugin`. |
| **nest.mjs** | Preset that spreads base config and adds Nest-specific overrides (currently empty rules). Exports `nextJsConfig` (name is legacy); can be used by back if it switches to this preset instead of composing in-app. |
| **base-for-next.mjs** | Slim shared config for use with `eslint-config-next`: only `turbo`, Prettier, and ignore patterns. No `import` or `@typescript-eslint` plugins, so it can be merged with Next’s config without “Cannot redefine plugin” errors. Used by the front app. |
| **next.mjs** | Preset that spreads full base and adds Next extends via FlatCompat; can trigger circular-reference issues when used with Next’s flat config, so the front uses `base-for-next` + Next configs instead. |
| **prettier-base.mjs** | Prettier-only config (trailingComma, endOfLine, tabWidth, semi, singleQuote). Not ESLint; shared Prettier options for apps/tools that want to reuse them. |
| **rules/require-id-in-typeorm-update.mjs** | Custom rule implementation: enforces that the second argument of TypeORM repository `update` calls includes an `id` property. Used by `plugin.mjs` and thus by the back app. Depends on `@typescript-eslint/utils`. |

### 2.2 Back app: `apps/back/`

| File | Purpose |
|------|--------|
| **eslint.config.mjs** | ESLint 9 flat config. Imports shared `baseConfig` and the custom plugin, then exports an array of config objects: (1) spread base, (2) ignores (default ignore everything, re-include `src`, exclude migrations/swagger/mocks), (3) plugins `@base`, languageOptions (parserOptions with `projectService`, `tsconfigRootDir`), and back-specific rules (e.g. `require-id-in-typeorm-update`, `no-floating-promises`, `explicit-function-return-type`). Typed as `Linter.FlatConfig[]`. |

### 2.3 Front app: `apps/front/`

| File | Purpose |
|------|--------|
| **eslint.config.mjs** | Uses shared config `@base/eslint-config/base-for-next` (turbo + Prettier + ignores), then Next’s flat configs (`eslint-config-next/core-web-vitals`, `eslint-config-next/typescript`) and `globalIgnores`. Does not use the full `base` or `plugin` to avoid plugin name conflicts with Next. |

---

## 3. Summary

- **TypeScript**: Shared base in `packages/typescript-config`; back extends `nestjs.json`, front has its own tsconfig.
- **ESLint**: Shared base + custom plugin in `packages/eslint-config`; back uses base + plugin in `eslint.config.mjs`; front uses `base-for-next` + Next’s config (to avoid plugin conflicts).
- **Path mapping** in the back app is defined in `apps/back/tsconfig.json` and is documented in [Back-TypeScript-Path-Mapping.md](./Back-TypeScript-Path-Mapping.md).
