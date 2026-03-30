'use client'

import Link from 'next/link'

import { Navbar } from '@/components/Navbar'
import { useTranslation } from '@/i18n/client'

export default function AdministrationLayout({
  children
}: {
  children: React.ReactNode
}) {
  const { t: tAdmin } = useTranslation('admin')

  return (
    <div className="bg-background flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:py-6">
        <nav
          className="mb-3 flex items-center gap-2 overflow-x-auto border-b border-zinc-200 pb-2 sm:mb-4 sm:gap-4 sm:pb-3"
          aria-label={tAdmin('administration.secondaryNav')}
        >
          <Link
            href="/bo/administration"
            className={
              'shrink-0 text-sm font-medium text-zinc-600 hover:text-zinc-900 sm:text-base'
            }
          >
            {tAdmin('administration.permissionsDashboard.title')}
          </Link>
          <span className="text-zinc-300" aria-hidden>
            |
          </span>
          <Link
            href="/bo/administration/users"
            className={
              'shrink-0 text-sm font-medium text-zinc-600 hover:text-zinc-900 sm:text-base'
            }
          >
            {tAdmin('administration.users.title')}
          </Link>
          <span className="text-zinc-300" aria-hidden>
            |
          </span>
          <Link
            href="/bo/administration/settings"
            className={
              'shrink-0 text-sm font-medium text-red-600 hover:text-zinc-900 sm:text-base'
            }
          >
            {tAdmin('administration.settings.title')}
          </Link>
        </nav>
        {children}
      </main>
    </div>
  )
}
