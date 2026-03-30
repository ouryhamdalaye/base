import {
  type Namespace,
  type TFunction,
  createInstance,
  type i18n
} from 'i18next'
import resourcesToBackend from 'i18next-resources-to-backend'
import { initReactI18next } from 'react-i18next/initReactI18next'

import type { Languages } from '@/types/language'

import { getOptions } from './settings'

async function initI18next<NS extends Namespace>(
  lng: Languages,
  ns: NS
): Promise<i18n> {
  const i18nInstance = createInstance()
  await i18nInstance
    .use(initReactI18next)
    .use(
      resourcesToBackend(
        (language: Languages, namespace: string) =>
          import(`./locales/${language}/${namespace}.json`)
      )
    )
    .init(
      getOptions(
        lng,
        Array.isArray(ns) ? ([...ns] as string[]) : (ns as string)
      )
    )
  return i18nInstance
}

/**
 * Gets the translation function for the given language and namespace.
 *
 * Use this only on the SERVER side.
 * For client side, use useTranslation from @/i18n/client.
 */
export async function initTranslations<Ns extends Namespace>(
  lng: Languages,
  ns: Ns
): Promise<{ t: TFunction<Ns>; i18n: i18n }> {
  const i18nextInstance = await initI18next(lng, ns)
  return {
    t: i18nextInstance.getFixedT(lng, ns),
    i18n: i18nextInstance
  }
}
