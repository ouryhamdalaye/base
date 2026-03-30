import type { UserConfig } from 'i18next-parser'

import { languages } from '@/i18n/settings'

export default {
  locales: [...languages],
  defaultNamespace: 'common',
  keepRemoved: true,
  input: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.{spec,test}.{ts,tsx}',
    '!**/node_modules/**'
  ],
  output: 'src/i18n/locales/$LOCALE/$NAMESPACE.json',
  sort: true,
  // (locale, namespace, key, value) – only namespace and key are used for the placeholder
  /* eslint-disable @typescript-eslint/no-unused-vars -- i18next-parser callback signature */
  defaultValue: (
    _locale?: string,
    namespace?: string,
    key?: string,
    _value?: string
  ): string => {
    return '_' + (namespace ?? '') + ':' + (key ?? '') + '__'
  }
  /* eslint-enable @typescript-eslint/no-unused-vars */
} satisfies UserConfig
