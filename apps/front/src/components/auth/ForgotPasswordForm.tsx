'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { requestPasswordReset } from '@/features/auth'
import { useT } from '@/i18n/client'

export function ForgotPasswordForm() {
  const router = useRouter()
  const tAuth = useT('auth')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await requestPasswordReset(email)
      setSuccess(true)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'requestFailed'
      setError(tAuth(msg))
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="mx-auto w-full max-w-sm rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-primary text-xl font-semibold">
          {tAuth('checkYourEmail')}
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          {tAuth('checkYourEmailDescriptionPrefix')}
          {email}
          {tAuth('checkYourEmailDescriptionSuffix')}
        </p>
        <button
          type="button"
          onClick={() => router.push('/login')}
          className="text-primary mt-4 text-sm font-medium underline"
        >
          {tAuth('backToLogin')}
        </button>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-sm flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-6 shadow-sm"
    >
      <h2 className="text-primary text-xl font-semibold">
        {tAuth('forgotPassword')}
      </h2>
      <p className="text-sm text-zinc-600">
        {tAuth('forgotPasswordDescription')}
      </p>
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
          {tAuth('email')}
        </span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          className="focus:ring-primary/50 rounded border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:ring-2"
        />
      </label>
      <button
        type="submit"
        disabled={loading}
        className="bg-primary mt-2 rounded px-4 py-2 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
      >
        {loading ? tAuth('sending') : tAuth('sendResetLink')}
      </button>
    </form>
  )
}
