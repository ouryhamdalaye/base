'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

import { useSession } from '@/lib/auth-client'
import { getErrorMessage } from '@/lib/errors'
import { useT, useTranslation } from '@/i18n/client'
import {
  getUsers,
  type UserListItem
} from '@/services/admin/user-roles-admin.service'

export function UsersListContent() {
  const router = useRouter()
  const params = useParams<{ lng?: string }>()
  const lng = params?.lng ?? ''
  const { data: session, isPending: sessionPending } = useSession()
  const tUi = useT('ui')
  const { t: tAdmin } = useTranslation('admin')

  const [users, setUsers] = useState<UserListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!session) return
    let cancelled = false
    setLoading(true)
    setError(null)
    getUsers()
      .then((res) => {
        if (!cancelled) setUsers(res.users)
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [session])

  useEffect(() => {
    if (!sessionPending && !session) {
      router.replace(
        lng
          ? `/${lng}/login?next=${encodeURIComponent('/bo/administration/users')}`
          : '/login'
      )
    }
  }, [session, sessionPending, router, lng])

  if (sessionPending || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
      </div>
    )
  }

  const basePath = lng
    ? `/${lng}/bo/administration/users`
    : '/bo/administration/users'

  return (
    <div className="mx-auto w-full max-w-4xl">
      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
        <h1 className="text-xl font-semibold text-zinc-900">
          {tAdmin('administration.users.title')}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          {tAdmin('administration.users.subtitle')}
        </p>
        {error && (
          <div
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            role="alert"
          >
            {error}
          </div>
        )}
        {loading && (
          <p className="mt-4 text-sm text-zinc-500">{tUi('ui.loading')}</p>
        )}
        {!loading && users.length === 0 && !error && (
          <p className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600">
            {tAdmin('administration.users.empty')}
          </p>
        )}
        {!loading && users.length > 0 && (
          <div className="mt-4 overflow-x-auto rounded-lg border border-zinc-200">
            <table className="min-w-full divide-y divide-zinc-200 text-left text-sm">
              <thead>
                <tr className="bg-zinc-50">
                  <th className="px-4 py-3 font-medium text-zinc-700">#</th>
                  <th className="px-4 py-3 font-medium text-zinc-700">
                    {tAdmin(
                      'administration.permissionsDashboard.userDetail.email'
                    )}
                  </th>
                  <th className="px-4 py-3 font-medium text-zinc-700">
                    {tAdmin(
                      'administration.permissionsDashboard.userDetail.name'
                    )}
                  </th>
                  <th
                    className="px-4 py-3 font-medium text-zinc-700"
                    aria-hidden
                  >
                    —
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 bg-white">
                {users.map((user) => (
                  <tr key={user.userId} className="hover:bg-zinc-50">
                    <td className="px-4 py-3 font-mono text-zinc-600">
                      {user.userId}
                    </td>
                    <td className="px-4 py-3 text-zinc-900">{user.email}</td>
                    <td className="px-4 py-3 text-zinc-900">
                      {[user.name, user.firstname].filter(Boolean).join(' ') ||
                        '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`${basePath}/${user.userId}`}
                        className="font-medium text-zinc-600 hover:text-zinc-900"
                      >
                        {tAdmin(
                          'administration.permissionsDashboard.userDetail.title'
                        )}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
