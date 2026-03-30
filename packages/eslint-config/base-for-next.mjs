import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

/**
 * Slim shared config for use with eslint-config-next. Omits plugins that Next
 * already provides (e.g. "import", "@typescript-eslint") to avoid "Cannot redefine plugin" errors.
 * Adds: turbo, prettier, and ignore patterns.
 */
/** @type {import("eslint").Linter.Config} */
export const config = [
  ...compat.config({
    extends: ["turbo", "plugin:prettier/recommended", "prettier"],
    ignorePatterns: [".turbo/", "dist/", "node_modules/", "coverage/"],
  }),
];
