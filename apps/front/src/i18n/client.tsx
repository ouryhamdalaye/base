'use client'

import i18next, { type FlatNamespace, type KeyPrefix } from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import resourcesToBackend from 'i18next-resources-to-backend'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useCookies } from 'react-cookie'
import {
  type FallbackNs,
  type UseTranslationOptions,
  type UseTranslationResponse,
  initReactI18next,
  useTranslation as useTranslationOrg
} from 'react-i18next'
import type Resources from '@/i18n/@types/resources'

import type { Languages } from '@/types/language'

import { cookieName, getOptions, languages } from './settings'

const runsOnServerSide = typeof window === 'undefined'

/** Server-injected language (layout script) so client first paint matches server and avoids hydration mismatch. */
const initialLng =
  typeof window !== 'undefined' &&
  languages.includes(
    (window as Window & { __I18N_LNG__?: string }).__I18N_LNG__ as Languages
  )
    ? ((window as Window & { __I18N_LNG__?: string }).__I18N_LNG__ as Languages)
    : undefined

i18next
  .use(initReactI18next)
  .use(LanguageDetector)
  .use(
    resourcesToBackend(
      (language: Languages, namespace: string) =>
        import(`./locales/${language}/${namespace}.json`)
    )
  )
  .init({
    ...getOptions(initialLng),
    detection: {
      order: ['path', 'htmlTag', 'cookie', 'navigator']
    },
    preload: runsOnServerSide ? [...languages] : []
  })

/**
 * Gets the translation function for the given source file by taking the language from the URL.
 *
 * Use this only on the CLIENT side.
 * For server side, use initTranslations from @/i18n/server.
 */
export function useTranslation<
  Ns extends FlatNamespace | readonly FlatNamespace[],
  KPrefix extends KeyPrefix<FallbackNs<Ns>> = undefined
>(
  ns: Ns,
  options?: UseTranslationOptions<KPrefix>
): UseTranslationResponse<FallbackNs<Ns>, KPrefix> {
  const { lng } = useParams<{ lng: Languages }>()
  const [cookies, setCookie] = useCookies([cookieName])

  const ret = useTranslationOrg(ns, options)
  const { i18n } = ret

  if (runsOnServerSide && lng && i18n.resolvedLanguage !== lng) {
    i18n.changeLanguage(lng)
  }

  const [activeLng, setActiveLng] = useState(i18n.resolvedLanguage)

  useEffect(() => {
    if (activeLng === i18n.resolvedLanguage) return
    setActiveLng(i18n.resolvedLanguage)
  }, [activeLng, i18n.resolvedLanguage])

  useEffect(() => {
    if (!lng || i18n.resolvedLanguage === lng) return
    i18n.changeLanguage(lng)
  }, [lng, i18n])

  useEffect(() => {
    if (cookies.i18next === lng) return
    setCookie(cookieName, lng ?? '', { path: '/' })
  }, [lng, cookies.i18next, setCookie])

  return ret
}

/**
 * Simple-typed translation hook to avoid "Type instantiation is excessively deep" in pages.
 * Uses the same i18n instance; ensure a parent (e.g. layout) calls useTranslation so URL/cookie sync runs.
 */
export function useT(
  ns: keyof Resources
): (key: string, options?: Record<string, string | number>) => string {
  const { t } = useTranslationOrg(ns)
  return t as (key: string, options?: Record<string, string | number>) => string
}
