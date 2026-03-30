import acceptLanguage from 'accept-language'
import { NextResponse } from 'next/server'

import { cookieName, fallbackLng, languages } from '@/i18n/settings'
import type { Languages } from '@/types/language'

import type { Middleware, MiddlewareFactory } from './types'

acceptLanguage.languages([...languages])

export const withI18n: MiddlewareFactory = (next: Middleware) => {
  return async (req, event) => {
    let lng: string | undefined

    if (req.cookies.has(cookieName)) {
      lng =
        acceptLanguage.get(req.cookies.get(cookieName)?.value ?? '') ??
        undefined
    }
    if (!lng)
      lng =
        acceptLanguage.get(req.headers.get('Accept-Language') ?? '') ??
        undefined
    if (!lng) lng = fallbackLng

    const currentPath = req.nextUrl.pathname
    const languageInPath = currentPath.split('/')[1]

    const isLanguageValid = languages.includes(languageInPath as Languages)

    if (!isLanguageValid && !currentPath.startsWith('/_next')) {
      const searchParams = req.nextUrl.searchParams.toString()
      const queryString = searchParams ? `?${searchParams}` : ''
      return NextResponse.redirect(
        new URL(`/${lng}${currentPath}${queryString}`, req.url)
      )
    }

    const response = await next(req, event)
    const res = response ?? NextResponse.next()
    res.headers.set('i18next', languageInPath || lng)
    if (req.headers.has('referer')) {
      const refererUrl = new URL(req.headers.get('referer') ?? '')
      const lngInReferer = languages.find((l) =>
        refererUrl.pathname.startsWith(`/${l}`)
      )
      if (lngInReferer && 'cookies' in res) {
        ;(res as NextResponse).cookies.set(cookieName, lngInReferer)
      }
    }
    return res
  }
}
