'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { resendVerificationEmail } from '@/features/auth'
import { useSession } from '@/lib/auth-client'
import { useT, useTranslation } from '@/i18n/client'
import { useUserRoles } from '@/lib/use-user-roles'
import { Navbar } from '@/components/Navbar'

export function ProfileContent() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const { roles } = useUserRoles(!!session?.user)
  const { t: tAuth } = useTranslation('auth')
  const tUser = useT('user')
  const tUi = useT('ui')
  const tAdmin = useT('admin')
  const [isResending, setIsResending] = useState(false)
  const [resendStatus, setResendStatus] = useState<'idle' | 'sent' | 'error'>(
    'idle'
  )
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  useEffect(() => {
    if (isPending) return
    if (!session) {
      router.replace('/login?next=/profile')
      return
    }
  }, [session, isPending, router])

  useEffect(() => {
    if (cooldownSeconds <= 0) return
    const timer = window.setTimeout(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [cooldownSeconds])

  if (isPending || !session) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
      </div>
    )
  }

  const { user } = session
  const emailVerified =
    (user as { emailVerified?: boolean }).emailVerified !== false

  const handleResendVerification = async () => {
    if (isResending || cooldownSeconds > 0) return
    setResendStatus('idle')
    setIsResending(true)
    try {
      await resendVerificationEmail(user.email ?? '')
      setResendStatus('sent')
      setCooldownSeconds(30)
    } catch {
      setResendStatus('error')
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="bg-background flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        {!emailVerified && (
          <div
            className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
            role="alert"
          >
            <p>{tAuth('emailNotVerifiedBanner')}</p>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={isResending || cooldownSeconds > 0}
              className="mt-2 rounded border border-amber-400 px-3 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isResending
                ? tAuth('sendingVerificationEmail')
                : cooldownSeconds > 0
                  ? `${tAuth('resendVerificationCooldown')} (${cooldownSeconds}s)`
                  : tAuth('resendVerificationEmail')}
            </button>
            {resendStatus === 'sent' && (
              <p className="mt-1 text-xs text-green-700">
                {tAuth('verificationEmailSent')}
              </p>
            )}
            {resendStatus === 'error' && (
              <p className="mt-1 text-xs text-red-700">
                {tAuth('emailVerificationDeliveryFailed')}
              </p>
            )}
          </div>
        )}

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <h1 className="text-primary text-xl font-semibold">
            {tAuth('profile')}
          </h1>
          {roles.length > 0 && (
            <p className="mt-2 text-sm text-zinc-600">
              {tAuth('youAreRole', {
                role: roles
                  .map((code) => {
                    const key = `administration.permissionsDashboard.roles.${code}`
                    const label = tAdmin(key)
                    return label === key ? code : label
                  })
                  .join(', ')
              })}
            </p>
          )}
          {roles.length === 0 && session?.user && (
            <p className="mt-2 text-sm text-zinc-500">{tAuth('noRole')}</p>
          )}
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-sm text-zinc-500">
                {tUser('identity.name')}
              </dt>
              <dd className="font-medium text-zinc-900">{user.name ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-sm text-zinc-500">
                {tUser('identity.firstname')}
              </dt>
              <dd className="font-medium text-zinc-900">
                {(user as { firstname?: string }).firstname ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-zinc-500">{tAuth('email')}</dt>
              <dd className="font-medium text-zinc-900">{user.email}</dd>
            </div>
          </dl>
          <p className="mt-6">
            <Link
              href="/"
              className="text-primary text-sm font-medium underline hover:no-underline"
            >
              ← Back to home
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
