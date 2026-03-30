'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { useSession } from '@/lib/auth-client'
import { getErrorMessage } from '@/lib/errors'
import { useT, useTranslation } from '@/i18n/client'
import {
  getPermissionsMatrix,
  toggleUserRole,
  type PermissionMatrixUser
} from '@/services/admin/permissions-admin.service'

type MobileTab = 'roles' | 'permissions'

const MOBILE_COLLAPSE_THRESHOLD = 10

function matchUserSearch(user: PermissionMatrixUser, query: string): boolean {
  if (!query.trim()) return true
  const q = query.trim().toLowerCase()
  const label = (user.label ?? '').toLowerCase()
  const email = (user.email ?? '').toLowerCase()
  const name = (user.name ?? '').toLowerCase()
  const firstname = (user.firstname ?? '').toLowerCase()
  return (
    label.includes(q) ||
    email.includes(q) ||
    name.includes(q) ||
    firstname.includes(q)
  )
}

function matchPermissionCode(
  user: PermissionMatrixUser,
  query: string
): boolean {
  if (!query.trim()) return true
  const q = query.trim().toLowerCase()
  return user.permissions.some(
    (p) =>
      p.code.toLowerCase().includes(q) ||
      (p.label ?? '').toLowerCase().includes(q)
  )
}

function matchRoleFilter(
  user: PermissionMatrixUser,
  roleCodes: string[]
): boolean {
  if (roleCodes.length === 0) return true
  return roleCodes.some((code) => user.roles.includes(code))
}

export function PermissionsDashboardContent() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const tUi = useT('ui')
  const { t: tAdmin } = useTranslation('admin')
  const [users, setUsers] = useState<PermissionMatrixUser[]>([])
  const [roles, setRoles] = useState<{ code: string; label: string }[]>([])
  const [permissions, setPermissions] = useState<
    { code: string; label: string }[]
  >([])
  const [usersWithoutPublicIdCount, setUsersWithoutPublicIdCount] = useState(0)
  const [usersWithoutRoleCount, setUsersWithoutRoleCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [mobileTab, setMobileTab] = useState<MobileTab>('roles')
  const [searchUser, setSearchUser] = useState('')
  const [searchPermissionCode, setSearchPermissionCode] = useState('')
  const [selectedRoleCodes, setSelectedRoleCodes] = useState<string[]>([])
  const [expandedMobileUserIds, setExpandedMobileUserIds] = useState<
    Set<number>
  >(new Set())

  const toggleMobileCard = useCallback((userId: number) => {
    setExpandedMobileUserIds((prev) => {
      const next = new Set(prev)
      if (next.has(userId)) next.delete(userId)
      else next.add(userId)
      return next
    })
  }, [])

  useEffect(() => {
    if (isPending) return
    if (!session) {
      router.replace('/login?next=/bo/administration')
    }
  }, [session, isPending, router])

  const loadData = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getPermissionsMatrix()
      setUsers(data.users)
      setRoles(data.roles)
      setPermissions(data.permissions)
      setUsersWithoutPublicIdCount(data.usersWithoutPublicIdCount)
      setUsersWithoutRoleCount(data.usersWithoutRoleCount)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!session) return
    void loadData()
  }, [session])

  const usersById = useMemo(
    () => new Map(users.map((user) => [user.userId, user])),
    [users]
  )

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      if (!matchUserSearch(user, searchUser)) return false
      if (!matchPermissionCode(user, searchPermissionCode)) return false
      if (!matchRoleFilter(user, selectedRoleCodes)) return false
      return true
    })
  }, [users, searchUser, searchPermissionCode, selectedRoleCodes])

  const prevMobileTabRef = useRef<MobileTab>('roles')
  useEffect(() => {
    if (
      prevMobileTabRef.current === 'permissions' ||
      mobileTab !== 'permissions'
    ) {
      prevMobileTabRef.current = mobileTab
      return
    }
    prevMobileTabRef.current = 'permissions'
    if (filteredUsers.length <= MOBILE_COLLAPSE_THRESHOLD) {
      setExpandedMobileUserIds(new Set(filteredUsers.map((u) => u.userId)))
    } else {
      setExpandedMobileUserIds(new Set())
    }
  }, [mobileTab, filteredUsers])

  const onToggle = async (
    userId: number,
    roleCode: string,
    currentEnabled: boolean
  ) => {
    const key = `${userId}:${roleCode}`
    setBusyKey(key)
    setError(null)
    try {
      const result = await toggleUserRole({
        userId,
        roleCode,
        enabled: !currentEnabled
      })
      if (!result.ok) {
        setError(result.message ?? 'Toggle failed')
        return
      }
      await loadData()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusyKey(null)
    }
  }

  if (isPending || !session) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
      <h1 className="text-primary text-xl font-semibold">
        {tAdmin('administration.permissionsDashboard.title')}
      </h1>
      <p className="mt-2 text-sm text-zinc-500">
        {tAdmin('administration.permissionsDashboard.subtitle')}
      </p>
      {usersWithoutRoleCount > 0 && (
        <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {tAdmin('administration.permissionsDashboard.alertNoRole', {
            count: usersWithoutRoleCount
          })}
        </div>
      )}
      {usersWithoutPublicIdCount > 0 && (
        <div className="mt-3 rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900">
          {tAdmin('administration.permissionsDashboard.alertNoPublicId', {
            count: usersWithoutPublicIdCount
          })}
          {process.env.NODE_ENV === 'development' && (
            <code>
              {tAdmin('administration.permissionsDashboard.runBackendCommand')}
            </code>
          )}
        </div>
      )}
      {loading && (
        <p className="mt-3 text-sm text-zinc-500">{tUi('ui.loading')}</p>
      )}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {!loading && (
        <>
          {/* Filtres: recherche + filtre par rôle */}
          <div className="mt-4 flex flex-col gap-3 rounded-lg border border-zinc-200 bg-zinc-50/50 p-3">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="sr-only" htmlFor="search-user">
                  {tAdmin(
                    'administration.permissionsDashboard.search.searchUserPlaceholder'
                  )}
                </label>
                <input
                  id="search-user"
                  type="search"
                  placeholder={tAdmin(
                    'administration.permissionsDashboard.search.searchUserPlaceholder'
                  )}
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="sr-only" htmlFor="search-permission">
                  {tAdmin(
                    'administration.permissionsDashboard.search.searchPermissionPlaceholder'
                  )}
                </label>
                <input
                  id="search-permission"
                  type="search"
                  placeholder={tAdmin(
                    'administration.permissionsDashboard.search.searchPermissionPlaceholder'
                  )}
                  value={searchPermissionCode}
                  onChange={(e) => setSearchPermissionCode(e.target.value)}
                  className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-zinc-500 focus:ring-1 focus:ring-zinc-500 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-1">
                <fieldset className="rounded-md border border-zinc-200 bg-white px-2 py-1.5">
                  <legend className="px-1 text-xs font-medium text-zinc-500">
                    {tAdmin(
                      'administration.permissionsDashboard.search.filterByRole'
                    )}
                  </legend>
                  <select
                    aria-label={tAdmin(
                      'administration.permissionsDashboard.search.filterByRole'
                    )}
                    value={selectedRoleCodes[0] ?? ''}
                    onChange={(e) => {
                      const v = e.target.value
                      setSelectedRoleCodes(v ? [v] : [])
                    }}
                    className="w-full bg-transparent text-sm focus:outline-none"
                  >
                    <option value="">
                      {tAdmin(
                        'administration.permissionsDashboard.search.allRoles'
                      )}
                    </option>
                    {roles.map((r) => (
                      <option key={r.code} value={r.code}>
                        {tAdmin(
                          'administration.permissionsDashboard.roles.' + r.code,
                          {
                            defaultValue: r.label
                          }
                        )}
                      </option>
                    ))}
                  </select>
                </fieldset>
              </div>
            </div>
          </div>

          {/* Mobile: global toggle + maps (collapsed in the Permissions tab) */}
          <div className="mt-4 flex flex-col gap-4 lg:hidden">
            <div
              className="inline-flex w-fit rounded-lg border border-zinc-200 bg-zinc-100 p-0.5"
              role="tablist"
              aria-label={tAdmin(
                'administration.permissionsDashboard.sectionRoles'
              )}
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'roles'}
                className={
                  'rounded-md px-4 py-2 text-sm font-medium transition-colors ' +
                  (mobileTab === 'roles'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600')
                }
                onClick={() => setMobileTab('roles')}
              >
                {tAdmin('administration.permissionsDashboard.sectionRoles')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobileTab === 'permissions'}
                className={
                  'rounded-md px-4 py-2 text-sm font-medium transition-colors ' +
                  (mobileTab === 'permissions'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600')
                }
                onClick={() => setMobileTab('permissions')}
              >
                {tAdmin(
                  'administration.permissionsDashboard.sectionPermissions'
                )}
              </button>
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              {filteredUsers.length} / {users.length}
            </p>
            {filteredUsers.map((user) => {
              const currentUser = usersById.get(user.userId) ?? user
              const isExpanded =
                mobileTab === 'roles' ||
                expandedMobileUserIds.has(currentUser.userId)
              const isCollapsible = mobileTab === 'permissions'
              return (
                <div
                  key={user.userId}
                  className={
                    'rounded-lg border shadow-sm ' +
                    (currentUser.hasInitialRole
                      ? 'border-zinc-200 bg-white'
                      : 'border-zinc-200 bg-zinc-50/80 text-zinc-500')
                  }
                >
                  <div
                    className={
                      'flex items-start justify-between gap-2 border-b border-zinc-200 p-4 ' +
                      (isCollapsible ? 'cursor-pointer' : '')
                    }
                    onClick={() =>
                      isCollapsible && toggleMobileCard(currentUser.userId)
                    }
                    role={isCollapsible ? 'button' : undefined}
                    aria-expanded={isCollapsible ? isExpanded : undefined}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-zinc-900">
                        {[
                          currentUser.name?.trim() || currentUser.label,
                          currentUser.firstname?.trim()
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      </div>
                      <div className="text-xs text-zinc-500">
                        #{currentUser.userId} · {currentUser.email}
                      </div>
                      <Link
                        href={`/bo/administration/users/${currentUser.userId}`}
                        className="mt-1 inline-block text-xs font-medium text-zinc-600 hover:text-zinc-900"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {tAdmin(
                          'administration.permissionsDashboard.userDetail.title'
                        )}
                      </Link>
                    </div>
                    {isCollapsible && (
                      <span
                        className={
                          'shrink-0 text-zinc-400 transition-transform ' +
                          (isExpanded ? 'rotate-180' : '')
                        }
                        aria-hidden
                      >
                        ▼
                      </span>
                    )}
                  </div>
                  {isExpanded && (
                    <div className="p-4 pt-3">
                      {mobileTab === 'roles' ? (
                        <div className="flex flex-wrap gap-2">
                          {roles.map((r) => {
                            const roleCode = r.code
                            const enabled = currentUser.roles.includes(roleCode)
                            const key = `${currentUser.userId}:${roleCode}`
                            return (
                              <label
                                key={r.code}
                                className={
                                  'inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ' +
                                  (enabled
                                    ? 'border-green-200 bg-green-50 text-green-800'
                                    : 'border-zinc-200 bg-zinc-50 text-zinc-600')
                                }
                                onClick={(e) => e.stopPropagation()}
                              >
                                <input
                                  type="checkbox"
                                  checked={enabled}
                                  disabled={
                                    busyKey === key ||
                                    !currentUser.hasInitialRole ||
                                    !currentUser.hasPublicUserId
                                  }
                                  onChange={() =>
                                    void onToggle(
                                      currentUser.userId,
                                      roleCode,
                                      enabled
                                    )
                                  }
                                  className="h-4 w-4 rounded border-zinc-300"
                                />
                                <span>
                                  {tAdmin('roles.' + r.code, {
                                    defaultValue: r.label
                                  })}
                                </span>
                              </label>
                            )
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {permissions.map((p) => {
                            const cell = currentUser.permissions.find(
                              (c) => c.code === p.code
                            )
                            const allowed = Boolean(cell?.allowed)
                            return (
                              <span
                                key={p.code}
                                className={
                                  allowed
                                    ? 'inline-flex rounded-md bg-green-100 px-2.5 py-1.5 text-xs text-green-700'
                                    : 'inline-flex rounded-md bg-zinc-100 px-2.5 py-1.5 text-xs text-zinc-500'
                                }
                                title={p.code}
                              >
                                {tAdmin(
                                  'permissions.' + p.code.replace(/\./g, '_'),
                                  { defaultValue: p.label }
                                )}{' '}
                                · {allowed ? 'allowed' : 'denied'}
                              </span>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Desktop: tableau */}
          <div className="mt-4 hidden overflow-x-auto rounded-lg border border-zinc-200 lg:block">
            <table className="min-w-full border-collapse text-sm">
              <thead className="bg-zinc-50">
                <tr>
                  <th className="border-b px-3 py-2 text-left">
                    {tAdmin('administration.permissionsDashboard.user')}
                  </th>
                  {roles.map((r) => (
                    <th key={r.code} className="border-b px-3 py-2 text-left">
                      {tAdmin(
                        'administration.permissionsDashboard.roles.' + r.code,
                        {
                          defaultValue: r.label
                        }
                      )}
                    </th>
                  ))}
                  {permissions.map((p) => (
                    <th
                      key={p.code}
                      className="border-b px-3 py-2 text-left"
                      title={p.code}
                    >
                      {tAdmin(
                        'administration.permissionsDashboard.permissions.' +
                          p.code.replace(/\./g, '_'),
                        {
                          defaultValue: p.label
                        }
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const currentUser = usersById.get(user.userId) ?? user
                  return (
                    <tr
                      key={user.userId}
                      className={
                        currentUser.hasInitialRole &&
                        currentUser.hasPublicUserId
                          ? 'odd:bg-white even:bg-zinc-50/30'
                          : 'bg-zinc-100/60 text-zinc-400'
                      }
                    >
                      <td className="border-b px-3 py-2">
                        <div className="font-medium text-zinc-900">
                          {[
                            currentUser.name?.trim() || currentUser.label,
                            currentUser.firstname?.trim()
                          ]
                            .filter(Boolean)
                            .join(' ')}
                        </div>
                        <div className="text-xs text-zinc-500">
                          #{currentUser.userId} - {currentUser.email}
                        </div>
                        <Link
                          href={`/bo/administration/users/${currentUser.userId}`}
                          className="mt-1 inline-block text-xs font-medium text-zinc-600 hover:text-zinc-900"
                        >
                          {tAdmin(
                            'administration.permissionsDashboard.userDetail.title'
                          )}
                        </Link>
                      </td>
                      {roles.map((r) => {
                        const roleCode = r.code
                        const enabled = currentUser.roles.includes(roleCode)
                        const key = `${currentUser.userId}:${roleCode}`
                        return (
                          <td key={r.code} className="border-b px-3 py-2">
                            <label className="inline-flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={enabled}
                                disabled={
                                  busyKey === key ||
                                  !currentUser.hasInitialRole ||
                                  !currentUser.hasPublicUserId
                                }
                                onChange={() =>
                                  void onToggle(
                                    currentUser.userId,
                                    roleCode,
                                    enabled
                                  )
                                }
                              />
                              <span className="text-xs text-zinc-500">
                                {!currentUser.hasPublicUserId
                                  ? 'missing user id'
                                  : !currentUser.hasInitialRole
                                    ? 'no initial role'
                                    : enabled
                                      ? tAdmin(
                                          'administration.permissionsDashboard.assigned'
                                        )
                                      : tAdmin(
                                          'administration.permissionsDashboard.off'
                                        )}
                              </span>
                            </label>
                          </td>
                        )
                      })}
                      {permissions.map((p) => {
                        const cell = currentUser.permissions.find(
                          (c) => c.code === p.code
                        )
                        const allowed = Boolean(cell?.allowed)
                        return (
                          <td key={p.code} className="border-b px-3 py-2">
                            <span
                              className={
                                allowed
                                  ? 'inline-flex rounded bg-green-100 px-2 py-1 text-xs text-green-700'
                                  : 'inline-flex rounded bg-red-100 px-2 py-1 text-xs text-zinc-500'
                              }
                              title={p.code}
                            >
                              {allowed
                                ? tAdmin(
                                    'administration.permissionsDashboard.allowed'
                                  )
                                : tAdmin(
                                    'administration.permissionsDashboard.denied'
                                  )}
                            </span>
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
