import { config as baseConfig } from '@base/eslint-config/prettier-base';

/** @type {import("prettier").Config} */
export default {
  ...baseConfig,
  importOrder: [
    '<THIRD_PARTY_MODULES>',
    'interface',
    '(?=content|api)',
    'context/',
    'mock/',
    'config',
    'utils/',
    '^../(.*)$',
  ],
};
