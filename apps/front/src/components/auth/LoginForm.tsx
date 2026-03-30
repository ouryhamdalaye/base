'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { login } from '@/features/auth'
import { useT } from '@/i18n/client'

export function LoginForm({ nextUrl }: { nextUrl?: string | null }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const tAuth = useT('auth')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login({ email, password })
      router.push(nextUrl ?? '/')
      router.refresh()
    } catch (err) {
      // TODO Prod: add Sentry
      const msg = err instanceof Error ? err.message : 'loginError'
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
      <h2 className="text-primary text-xl font-semibold">{tAuth('login')}</h2>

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

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-zinc-700">
          {tAuth('password')}
        </span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
          className="focus:ring-primary/50 rounded border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:ring-2"
        />
      </label>

      <div className="flex flex-col gap-3">
        <button
          type="submit"
          disabled={loading}
          className="bg-primary mt-2 rounded px-4 py-2 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {loading ? tAuth('loggingIn') : tAuth('login')}
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <Link
            href="/forgot-password"
            className="text-primary font-medium underline hover:no-underline"
          >
            {tAuth('forgotPassword')}
          </Link>
          <Link
            href="/signup"
            className="font-medium text-zinc-600 hover:text-zinc-900"
          >
            {tAuth('signup')}
          </Link>
        </div>
      </div>
    </form>
  )
}
