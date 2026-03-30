import { FlatCompat } from "@eslint/eslintrc";
import { config as baseForNextConfig } from "@base/eslint-config/base-for-next";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

/** @type {import("eslint").Linter.Config} */
export const nextJsConfig = [
  ...baseForNextConfig,
  ...compat.config({
    extends: ["next", "next/core-web-vitals", "next/typescript"],
  }),
  {
    ignores: [".next/**", "out/**", "build/**", "next-env.d.ts"],
  },
];
