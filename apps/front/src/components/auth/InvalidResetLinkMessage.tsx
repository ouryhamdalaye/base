'use client'

import Link from 'next/link'
import { useT } from '@/i18n/client'

export function InvalidResetLinkMessage() {
  const tAuth = useT('auth')

  return (
    <div className="w-full max-w-sm rounded-lg border border-red-200 bg-red-50 p-6 text-center">
      <h2 className="text-xl font-semibold text-red-800">
        {tAuth('invalidResetLink')}
      </h2>
      <p className="mt-2 text-sm text-red-700">
        {tAuth('invalidResetLinkDescription')}
      </p>
      <Link
        href="/forgot-password"
        className="text-primary mt-4 inline-block text-sm font-medium underline"
      >
        {tAuth('requestNewLink')}
      </Link>
    </div>
  )
}
