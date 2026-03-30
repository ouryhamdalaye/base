'use client'

import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { useSession } from '@/lib/auth-client'
import { logout } from '@/features/auth'
import { useT } from '@/i18n/client'
import { canShowNavLink } from '@/lib/nav-menu'
import { useUserRoles } from '@/lib/use-user-roles'

const LOGO_SRC = '/logos/logo.png'

export function Navbar() {
  const router = useRouter()
  const { data: session } = useSession()
  const { roles, isPending } = useUserRoles(!!session)
  const tAuth = useT('auth')

  const handleLogout = async () => {
    await logout()
    router.push('/')
    router.refresh()
  }

  return (
    <header className="border-b border-zinc-200 bg-white px-4 py-3">
      <div className="mx-auto flex max-w-2xl items-center justify-between">
        <Link href="/">
          <Image
            src={LOGO_SRC}
            alt="Logo"
            width={120}
            height={48}
            className="h-8 w-auto object-contain"
          />
        </Link>
        <nav className="flex items-center gap-4">
          {session ? (
            <>
              {canShowNavLink('profile', roles) && (
                <Link
                  href="/profile"
                  className="text-primary text-sm font-medium underline hover:no-underline"
                >
                  {tAuth('profile')}
                </Link>
              )}
              {!isPending && canShowNavLink('dashboard', roles) && (
                <Link
                  href="/bo/dashboard"
                  className="text-primary text-sm font-medium underline hover:no-underline"
                >
                  {tAuth('nav.dashboard')}
                </Link>
              )}
              {!isPending && canShowNavLink('administration', roles) && (
                <Link
                  href="/bo/administration"
                  className="text-primary text-sm font-medium underline hover:no-underline"
                >
                  {tAuth('nav.administration')}
                </Link>
              )}
              {canShowNavLink('logout', roles) && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-sm font-medium text-zinc-600 hover:text-zinc-900"
                >
                  {tAuth('logout')}
                </button>
              )}
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-primary text-sm font-medium underline hover:no-underline"
              >
                {tAuth('login')}
              </Link>
              <Link
                href="/signup"
                className="text-sm font-medium text-zinc-600 hover:text-zinc-900"
              >
                {tAuth('signup')}
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
