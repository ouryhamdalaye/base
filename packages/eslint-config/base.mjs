import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

/** @type {import("eslint").Linter.Config} */
export const config = [
  ...compat.config({
    extends: [
      "plugin:@typescript-eslint/recommended",
      "plugin:prettier/recommended",
      "prettier",
      "turbo",
      "plugin:jest/recommended",
    ],
    plugins: ["@typescript-eslint", "import", "unused-imports", "jest"],
    parser: "@typescript-eslint/parser",

    ignorePatterns: [".turbo/", "dist/", "node_modules/", "coverage/"],

    rules: {
      "@typescript-eslint/no-inferrable-types": 0,
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "import/no-duplicates": "warn",
      "import/order": [
        "warn",
        {
          groups: ["builtin", "external", "internal"],
          "newlines-between": "always",
          alphabetize: { order: "asc", caseInsensitive: true },
        },
      ],
      "sort-imports": [
        "warn",
        {
          ignoreCase: false,
          ignoreDeclarationSort: true,
          ignoreMemberSort: false,
          memberSyntaxSortOrder: ["none", "all", "single", "multiple"],
        },
      ],
      "jest/no-mocks-import": "off",
    },
  }),
];
