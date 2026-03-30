'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Navbar } from '@/components/Navbar'
import { useSession } from '@/lib/auth-client'
import { AppError, getErrorMessage } from '@/lib/errors'
import { useT } from '@/i18n/client'
import {
  getPermissionHealth,
  type PermissionHealthResponse
} from '@/services/permission-health/permission-health.service'

export function PermissionHealthContent() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const tUi = useT('ui')
  const [data, setData] = useState<PermissionHealthResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [accessDenied, setAccessDenied] = useState(false)

  useEffect(() => {
    if (isPending) return
    if (!session) {
      router.replace('/login?next=/permission-health')
    }
  }, [session, isPending, router])

  useEffect(() => {
    if (!session) return
    const run = async () => {
      setLoading(true)
      setError(null)
      setAccessDenied(false)
      try {
        setData(await getPermissionHealth())
      } catch (err) {
        if (err instanceof AppError && err.status === 403) {
          setAccessDenied(true)
        } else {
          setError(getErrorMessage(err))
        }
      } finally {
        setLoading(false)
      }
    }
    void run()
  }, [session])

  if (isPending || !session) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
      </div>
    )
  }

  return (
    <div className="bg-background flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <h1 className="text-primary text-xl font-semibold">
            Permission health
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            Buttons are disabled when permission is missing.
          </p>

          {loading && <p className="mt-4 text-sm text-zinc-500">Loading...</p>}
          {accessDenied && (
            <p className="mt-4 text-sm text-amber-600">
              {tUi('ui.accessDenied')}
            </p>
          )}
          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

          {data && (
            <>
              <div className="mt-4 rounded border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-700">
                <p>
                  <strong>User:</strong> {data.userId}
                </p>
                <p>
                  <strong>Primary role:</strong> {data.role ?? 'none'}
                </p>
                <p>
                  <strong>Roles:</strong>{' '}
                  {data.roles.length > 0 ? data.roles.join(', ') : 'none'}
                </p>
                <p>
                  <strong>permVersion:</strong> {data.permVersion}
                </p>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {data.actions.map((action) => (
                  <button
                    key={`${action.code}:${action.scope}`}
                    type="button"
                    disabled={!action.allowed}
                    className="rounded border border-zinc-300 px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <div className="font-medium">{action.label}</div>
                    <div className="text-xs text-zinc-500">
                      {action.code} ({action.scope}) -{' '}
                      {action.allowed ? 'allowed' : 'denied'}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
