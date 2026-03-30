// @ts-check
import { config as baseConfig } from '@base/eslint-config/base';
import basePlugin from '@base/eslint-config/plugin';

/** @type {import("eslint").Linter.Config[]} */
export default [
  ...baseConfig,
  {
    ignores: [
      // Ignore everything by default
      '**/*',

      // Re-include src
      '!src',
      '!src/**',

      // Ignore specific files inside src
      'src/database/migrations/**',
      'src/**/*.swagger.ts',
      'src/**/__mocks__/**',
    ],
  },
  {
    plugins: {
      '@base': basePlugin,
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        sourceType: 'module',
      },
    },
    rules: {
      '@base/require-id-in-typeorm-update': 'error',
      '@typescript-eslint/no-floating-promises': [
        'error',
        { ignoreVoid: true },
      ],
      '@typescript-eslint/require-await': 'error',
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        {
          allowExpressions: false,
          allowHigherOrderFunctions: false,
          allowTypedFunctionExpressions: false,
          allowIIFEs: true,
        },
      ],
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
    },
  },
];
