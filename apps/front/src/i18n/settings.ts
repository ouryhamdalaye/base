import type { InitOptions } from 'i18next'

import { defaultLanguage, type Languages } from '@/types/language'

export const fallbackLng: Languages = defaultLanguage
export const languages: readonly Languages[] = ['fr', 'ar', 'en']
export const defaultNS = 'common' as const
export const cookieName = 'i18next'

export function getOptions(
  lng?: Languages,
  ns: string | string[] = defaultNS
): InitOptions {
  return {
    supportedLngs: [...languages],
    fallbackLng,
    lng: lng ?? fallbackLng,
    fallbackNS: defaultNS,
    defaultNS,
    ns,
    interpolation: {
      escapeValue: false
    }
  }
}
