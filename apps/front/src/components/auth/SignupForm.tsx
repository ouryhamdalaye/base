'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signUp, type SignUpPayload } from '@/features/auth'
import {
  getPasswordPolicyDescription,
  validatePassword
} from '@/lib/auth/password-policy'
import { useT } from '@/i18n/client'
import { useTranslationWithDynamicKeys } from '@/i18n/useTranslationWithDynamicKeys'

export function SignupForm() {
  const router = useRouter()
  const tAuth = useT('auth')
  const tAuthDynamic = useTranslationWithDynamicKeys('auth')
  const tUser = useT('user')
  const [name, setName] = useState('')
  const [firstname, setFirstname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password !== confirmPassword) {
      setError(tAuth('passwordsDoNotMatch'))
      return
    }
    const policyErrors = validatePassword(password)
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
      const payload: SignUpPayload = { name, firstname, email, password }
      await signUp(payload)
      router.push('/')
      router.refresh()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'signupError'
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
      <h2 className="text-primary text-xl font-semibold">{tAuth('signup')}</h2>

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
          {tUser('identity.name')}
        </span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          autoComplete="name"
          className="focus:ring-primary/50 rounded border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:ring-2"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-zinc-700">
          {tUser('identity.firstname')}
        </span>
        <input
          type="text"
          value={firstname}
          onChange={(e) => setFirstname(e.target.value)}
          required
          autoComplete="given-name"
          className="focus:ring-primary/50 rounded border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:ring-2"
        />
      </label>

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
        {loading ? tAuth('creatingAccount') : tAuth('createAccount')}
      </button>
    </form>
  )
}
