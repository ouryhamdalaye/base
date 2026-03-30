'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'

import { useSession } from '@/lib/auth-client'
import { getErrorMessage } from '@/lib/errors'
import { useT, useTranslation } from '@/i18n/client'
import {
  getRoles,
  type RoleListItem
} from '@/services/admin/admin-roles.service'
import {
  addUserRole,
  getUserRoles,
  removeUserRole,
  type UserRoleItem,
  type UserRolesResponse
} from '@/services/admin/user-roles-admin.service'
import { addUserRoleFormSchema } from '@/lib/schemas/user-role.schema'
import { useUserRoles } from '@/lib/use-user-roles'

const SUPER_ADMIN_CODE = 'super_admin'

type Props = { userId: string }

export function UserRolesContent({ userId }: Props) {
  const router = useRouter()
  const params = useParams<{ lng?: string }>()
  const lng = params?.lng ?? ''
  const { data: session, isPending: sessionPending } = useSession()
  const { roles: myRoles } = useUserRoles(!!session)
  const tUi = useT('ui')
  const { t: tAdmin } = useTranslation('admin')

  const [data, setData] = useState<UserRolesResponse | null>(null)
  const [allRoles, setAllRoles] = useState<RoleListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [addRoleId, setAddRoleId] = useState('')
  const [addRoleError, setAddRoleError] = useState<string | null>(null)
  const [busyRemove, setBusyRemove] = useState<string | null>(null)
  const [removeConfirm, setRemoveConfirm] = useState<UserRoleItem | null>(null)

  const isSuperAdmin = myRoles.includes(SUPER_ADMIN_CODE)
  const canAssignSuperAdmin = isSuperAdmin

  const loadUserRoles = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [userData, rolesList] = await Promise.all([
        getUserRoles(userId),
        getRoles()
      ])
      setData(userData)
      setAllRoles(rolesList)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    if (!session) return
    void loadUserRoles()
  }, [session, loadUserRoles])

  useEffect(() => {
    if (!sessionPending && !session) {
      const next = `/bo/administration/users/${userId}`
      router.replace(
        lng ? `/${lng}/login?next=${encodeURIComponent(next)}` : '/login'
      )
    }
  }, [session, sessionPending, router, userId, lng])

  const assignedIds = new Set(data?.roles.map((r) => r.id) ?? [])
  const availableRoles = allRoles.filter((r) => !assignedIds.has(r.id))
  const canAddRole = (role: RoleListItem) =>
    role.code !== SUPER_ADMIN_CODE || canAssignSuperAdmin
  const filteredAvailableRoles = availableRoles.filter(canAddRole)

  const handleAddRole = async () => {
    const parsed = addUserRoleFormSchema.safeParse({ roleId: addRoleId })
    if (!parsed.success) {
      setAddRoleError(parsed.error.issues.map((e) => e.message).join('; '))
      return
    }
    setAddRoleError(null)
    try {
      const updated = await addUserRole(userId, parsed.data.roleId)
      setData(updated)
      setAddRoleId('')
      setSuccessMessage(
        tAdmin('administration.permissionsDashboard.userDetail.roleAdded')
      )
      setTimeout(() => setSuccessMessage(null), 3009)
    } catch (err) {
      setAddRoleError(getErrorMessage(err))
    }
  }

  const handleRemoveClick = (role: UserRoleItem) => {
    if (role.code === SUPER_ADMIN_CODE && !canAssignSuperAdmin) return
    setRemoveConfirm(role)
  }

  const handleRemoveConfirm = async () => {
    if (!removeConfirm) return
    setBusyRemove(removeConfirm.id)
    setError(null)
    try {
      const updated = await removeUserRole(userId, removeConfirm.id)
      setData(updated)
      setRemoveConfirm(null)
      setSuccessMessage(
        tAdmin('administration.permissionsDashboard.userDetail.roleRemoved')
      )
      setTimeout(() => setSuccessMessage(null), 3009)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusyRemove(null)
    }
  }

  const handleRemoveCancel = () => {
    setRemoveConfirm(null)
  }

  const canRemoveRole = (role: UserRoleItem) =>
    role.code !== SUPER_ADMIN_CODE || canAssignSuperAdmin

  if (sessionPending || !session) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
      </div>
    )
  }

  const usersListHref = `/bo/administration/users`

  return (
    <div className="mx-auto w-full max-w-3xl">
      <nav
        className="mb-4"
        aria-label={tAdmin('administration.users.backToList')}
      >
        <Link
          href={usersListHref}
          className="inline-flex items-center gap-1 text-sm font-medium text-zinc-600 hover:text-zinc-900"
        >
          ← {tAdmin('administration.users.backToList')}
        </Link>
      </nav>
      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
        {loading && (
          <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
        )}
        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        )}
        {successMessage && (
          <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {successMessage}
          </div>
        )}

        {!loading && data && (
          <>
            <h1 className="text-primary text-xl font-semibold">
              {tAdmin('administration.permissionsDashboard.userDetail.title')}
            </h1>
            <div className="mt-4 rounded-lg border border-zinc-200 bg-zinc-50/50 p-4">
              <dl className="grid gap-2 text-sm sm:grid-cols-[auto_1fr]">
                <dt className="font-medium text-zinc-500">
                  {tAdmin(
                    'administration.permissionsDashboard.userDetail.email'
                  )}
                </dt>
                <dd>{data.user.email}</dd>
                <dt className="font-medium text-zinc-500">
                  {tAdmin(
                    'administration.permissionsDashboard.userDetail.name'
                  )}
                </dt>
                <dd>
                  {[data.user.name, data.user.firstname]
                    .filter(Boolean)
                    .join(' ') || '—'}
                </dd>
              </dl>
            </div>

            <section className="mt-6" aria-labelledby="assigned-roles-heading">
              <h2
                id="assigned-roles-heading"
                className="text-lg font-medium text-zinc-900"
              >
                {tAdmin(
                  'administration.permissionsDashboard.userDetail.assignedRoles'
                )}
              </h2>
              {data.roles.length === 0 ? (
                <p className="mt-2 text-sm text-zinc-500">
                  {tAdmin(
                    'administration.permissionsDashboard.userDetail.noRoles'
                  )}
                </p>
              ) : (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {data.roles.map((role) => (
                    <li key={role.id}>
                      <span
                        className={
                          'inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm ' +
                          (role.code === SUPER_ADMIN_CODE
                            ? 'border-amber-200 bg-amber-50 text-amber-900'
                            : 'border-zinc-200 bg-zinc-100 text-zinc-800')
                        }
                      >
                        {tAdmin(
                          'administration.permissionsDashboard.roles.' +
                            role.code,
                          {
                            defaultValue: role.label
                          }
                        )}
                        {canRemoveRole(role) && (
                          <button
                            type="button"
                            disabled={busyRemove === role.id}
                            onClick={() => handleRemoveClick(role)}
                            className="ml-1 rounded p-0.5 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-800 disabled:opacity-50"
                            aria-label={tAdmin(
                              'administration.permissionsDashboard.userDetail.removeRole',
                              {
                                role: role.label
                              }
                            )}
                          >
                            ×
                          </button>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="mt-6" aria-labelledby="add-role-heading">
              <h2
                id="add-role-heading"
                className="text-lg font-medium text-zinc-900"
              >
                {tAdmin(
                  'administration.permissionsDashboard.userDetail.addRole'
                )}
              </h2>
              {filteredAvailableRoles.length === 0 ? (
                <p className="mt-2 text-sm text-zinc-500">
                  {tAdmin(
                    'administration.permissionsDashboard.userDetail.allRolesAssigned'
                  )}
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <select
                    value={addRoleId}
                    onChange={(e) => {
                      setAddRoleId(e.target.value)
                      setAddRoleError(null)
                    }}
                    className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 focus:outline-none"
                    aria-label={tAdmin(
                      'administration.permissionsDashboard.userDetail.selectRole'
                    )}
                  >
                    <option value="">
                      {tAdmin(
                        'administration.permissionsDashboard.userDetail.selectRole'
                      )}
                    </option>
                    {filteredAvailableRoles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {tAdmin(
                          'administration.permissionsDashboard.roles.' + r.code,
                          {
                            defaultValue: r.label
                          }
                        )}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!addRoleId}
                    onClick={() => void handleAddRole()}
                    className="rounded-md bg-zinc-800 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
                  >
                    {tAdmin(
                      'administration.permissionsDashboard.userDetail.addRoleButton'
                    )}
                  </button>
                </div>
              )}
              {addRoleError && (
                <p className="mt-2 text-sm text-red-600">{addRoleError}</p>
              )}
            </section>
          </>
        )}

        {!loading && !data && !error && (
          <p className="text-sm text-zinc-500">
            {tAdmin(
              'administration.permissionsDashboard.userDetail.userNotFound'
            )}
          </p>
        )}
      </div>

      {removeConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-remove-title"
        >
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
            <h3
              id="confirm-remove-title"
              className="text-lg font-medium text-zinc-900"
            >
              {tAdmin(
                'administration.permissionsDashboard.userDetail.confirmRemoveTitle'
              )}
            </h3>
            <p className="mt-2 text-sm text-zinc-600">
              {tAdmin(
                'administration.permissionsDashboard.userDetail.confirmRemoveMessage',
                {
                  role: removeConfirm.label
                }
              )}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={handleRemoveCancel}
                className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                {tAdmin('administration.settings.roles.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleRemoveConfirm()}
                disabled={busyRemove !== null}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500 disabled:opacity-50"
              >
                {tAdmin(
                  'administration.permissionsDashboard.userDetail.removeRoleButton'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
