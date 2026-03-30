import { NextRequest, NextResponse } from 'next/server'
import { getSessionCookie } from 'better-auth/cookies'

import { withI18n } from '@/middlewares/withI18n'
import { languages } from '@/i18n/settings'

const PROTECTED_PATH_PREFIXES = ['/dashboard', '/onboarding', '/profile']

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PATH_PREFIXES.some((prefix) => pathname.includes(prefix))
}

/** Path without locale segment so front can use locale-less routes (e.g. /profile). */
function pathWithoutLocale(pathname: string): string {
  const segment = pathname.split('/')[1]
  if (segment && languages.includes(segment as (typeof languages)[number])) {
    const rest = pathname.slice(segment.length + 2) || '/'
    return rest.startsWith('/') ? rest : `/${rest}`
  }
  return pathname
}

async function proxy(request: NextRequest): Promise<Response> {
  if (isProtectedPath(request.nextUrl.pathname)) {
    const sessionCookie = getSessionCookie(request)
    // TODO(auth-debug): remove temporary middleware diagnostics when stable.
    console.info('[Auth][proxy] protected-route-check', {
      pathname: request.nextUrl.pathname,
      isProtected: true,
      hasSessionCookie: Boolean(sessionCookie),
      redirectTriggered: !sessionCookie
    })
    if (!sessionCookie) {
      const pathname = request.nextUrl.pathname
      const lng = pathname.split('/')[1] ?? 'fr'
      const loginPath = `/${lng}/login`
      const nextUrl = new URL(loginPath, request.url)
      nextUrl.searchParams.set('next', pathWithoutLocale(pathname))
      return NextResponse.redirect(nextUrl)
    }
  }

  return NextResponse.next()
}

export default withI18n(proxy)

export const config = {
  // Run proxy (i18n + auth) on all pathnames except static/api assets
  matcher: [
    '/((?!api|_next/static|_next/image|assets|images|documents|logos|favicon.ico|sw.js|site.webmanifest).*)'
  ]
}
