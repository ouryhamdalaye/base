'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { resetPassword } from '@/features/auth'
import {
  getPasswordPolicyDescription,
  validatePassword
} from '@/lib/auth/password-policy'
import { useT } from '@/i18n/client'
import { useTranslationWithDynamicKeys } from '@/i18n/useTranslationWithDynamicKeys'

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter()
  const tAuth = useT('auth')
  const tAuthDynamic = useTranslationWithDynamicKeys('auth')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Strip token/error query parameters after initial render to reduce leak surface.
    const { pathname, hash, search } = window.location
    if (!search) return
    window.history.replaceState(window.history.state, '', `${pathname}${hash}`)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (newPassword !== confirmPassword) {
      setError(tAuth('passwordsDoNotMatch'))
      return
    }
    const policyErrors = validatePassword(newPassword)
    if (policyErrors.length > 0) {
      setError(
        policyErrors
          .map((err) => tAuthDynamic(`passwordPolicy.${err.code}`))
          .join('. ')
      )
      return
    }
    setLoading(true)
    try {
      await resetPassword(token, newPassword)
      router.push('/login')
      router.refresh()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'resetFailed'
      setError(tAuth(msg))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
    >
      <h2 className="text-primary text-xl font-semibold">
        {tAuth('setNewPassword')}
      </h2>
      {error && (
        <p
          className="rounded bg-red-50 px-3 py-2 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      )}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-zinc-700">
          {tAuth('newPassword')}
        </span>
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          className="focus:ring-primary/50 rounded border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:ring-2"
        />
        <p className="text-xs text-zinc-500">
          {getPasswordPolicyDescription()}
        </p>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-zinc-700">
          {tAuth('confirmPassword')}
        </span>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={8}
          autoComplete="new-password"
          className="focus:ring-primary/50 rounded border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:ring-2"
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="bg-primary mt-2 rounded px-4 py-2 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
      >
        {loading ? tAuth('resetting') : tAuth('resetPassword')}
      </button>
    </form>
  )
}
