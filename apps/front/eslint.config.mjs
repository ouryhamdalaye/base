import { nextJsConfig } from '@base/eslint-config/next-js'

const config = [
  ...nextJsConfig,
  {
    ignores: [
      '*.config.mjs',
      'src/components/ui/**',
      'src/i18n/@types/resources.d.ts',
      'src/lib/api/schema.d.ts'
    ]
  },
  {
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-i18next',
              importNames: ['useTranslation'],
              message:
                'Please import useTranslation from @/i18n/client instead.'
            }
          ]
        }
      ]
    }
  },
  {
    files: ['src/i18n/client.tsx'],
    rules: {
      'no-restricted-imports': 'off'
    }
  }
]

export default config
