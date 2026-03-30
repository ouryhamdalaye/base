import { FlatCompat } from "@eslint/eslintrc";
import { config as baseConfig } from "@base/eslint-config/base";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

/** @type {import("eslint").Linter.Config} */
export const nextJsConfig = [
  ...baseConfig,
  ...compat.config({
    rules: {},
  }),
];
