'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from '@/i18n/client'

import { useT } from '@/i18n/client'
import {
  createRoleFormSchema,
  type CreateRoleFormValues,
  updateRoleFormSchema,
  type UpdateRoleFormValues
} from '@/lib/schemas/role.schema'
import {
  assignRolePermission,
  createRole,
  deleteRole,
  getRolePermissions,
  getRoles,
  removeRolePermission,
  updateRole,
  type RoleListItem,
  type RolePermissionItem
} from '@/services/admin/admin-roles.service'
import { getPermissions } from '@/services/admin/admin-permission-catalog.service'
import { getCurrentUserRoleLevel } from '@/services/auth/me-roles.service'

export function RolesSettingsTab() {
  useTranslation('admin')
  const tAdmin = useT('admin')
  const tUi = useT('ui')
  const [roles, setRoles] = useState<RoleListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [editRole, setEditRole] = useState<RoleListItem | null>(null)
  const [deleteRoleItem, setDeleteRoleItem] = useState<RoleListItem | null>(
    null
  )
  const [createForm, setCreateForm] = useState<CreateRoleFormValues>({
    code: '',
    label: ''
  })
  const [editForm, setEditForm] = useState<UpdateRoleFormValues>({ label: '' })
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({})
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [managePermissionsRole, setManagePermissionsRole] =
    useState<RoleListItem | null>(null)
  const [rolePermissions, setRolePermissions] = useState<RolePermissionItem[]>(
    []
  )
  const [scopeFilter, setScopeFilter] = useState<string>('')
  const [allPermissionsCatalog, setAllPermissionsCatalog] = useState<
    { id: string; code: string; label: string }[]
  >([])
  const [assignPermissionCode, setAssignPermissionCode] = useState('')
  const [assignScope, setAssignScope] = useState<string>('site')
  const [permissionsModalLoading, setPermissionsModalLoading] = useState(false)
  const [permissionsModalError, setPermissionsModalError] = useState<
    string | null
  >(null)
  const [permissionsModalSuccess, setPermissionsModalSuccess] = useState<
    string | null
  >(null)
  const [userRoleLevel, setUserRoleLevel] = useState<number>(0)

  const loadRoles = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setRoles(await getRoles())
    } catch {
      setError(tAdmin('administration.settings.roles.errorLoad'))
    } finally {
      setLoading(false)
    }
  }, [tAdmin])

  useEffect(() => {
    void loadRoles()
  }, [loadRoles])

  useEffect(() => {
    if (!success && !error) return
    const t = setTimeout(() => {
      setSuccess(null)
      setError(null)
    }, 5000)
    return () => clearTimeout(t)
  }, [success, error])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = createRoleFormSchema.safeParse(createForm)
    if (!parsed.success) {
      const field: Record<string, string> = {}
      const fieldErrors = parsed.error.flatten().fieldErrors
      if (fieldErrors) {
        Object.entries(fieldErrors).forEach(
          ([k, v]) => (field[k] = Array.isArray(v) ? (v[0] ?? '') : (v ?? ''))
        )
      }
      setCreateErrors(field)
      return
    }
    setCreateErrors({})
    setSubmitting(true)
    try {
      await createRole(parsed.data)
      setSuccess(tAdmin('administration.settings.roles.created'))
      setCreateOpen(false)
      setCreateForm({ code: '', label: '' })
      await loadRoles()
    } catch {
      setError(tAdmin('administration.settings.roles.errorCreate'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editRole) return
    const parsed = updateRoleFormSchema.safeParse(editForm)
    if (!parsed.success) {
      const field: Record<string, string> = {}
      const fieldErrors = parsed.error.flatten().fieldErrors
      if (fieldErrors) {
        Object.entries(fieldErrors).forEach(
          ([k, v]) => (field[k] = Array.isArray(v) ? (v[0] ?? '') : (v ?? ''))
        )
      }
      setEditErrors(field)
      return
    }
    setEditErrors({})
    setSubmitting(true)
    try {
      await updateRole(editRole.code, parsed.data)
      setSuccess(tAdmin('administration.settings.roles.updated'))
      setEditRole(null)
      await loadRoles()
    } catch {
      setError(tAdmin('administration.settings.roles.errorUpdate'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteRoleItem) return
    setSubmitting(true)
    try {
      await deleteRole(deleteRoleItem.code)
      setSuccess(tAdmin('administration.settings.roles.deleted'))
      setDeleteRoleItem(null)
      await loadRoles()
    } catch {
      setError(tAdmin('administration.settings.roles.errorDelete'))
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (role: RoleListItem) => {
    setEditRole(role)
    setEditForm({ label: role.label })
    setEditErrors({})
  }

  const openManagePermissions = useCallback(
    async (role: RoleListItem) => {
      setManagePermissionsRole(role)
      setScopeFilter('')
      setRolePermissions([])
      setPermissionsModalError(null)
      setPermissionsModalSuccess(null)
      setPermissionsModalLoading(true)
      try {
        const [level, catalog] = await Promise.all([
          getCurrentUserRoleLevel(),
          getPermissions()
        ])
        setUserRoleLevel(level)
        setAllPermissionsCatalog(
          catalog.map((p) => ({ id: p.id, code: p.code, label: p.label }))
        )
        setAssignPermissionCode('')
        setAssignScope('site')
      } catch {
        setPermissionsModalError(
          tAdmin('administration.settings.roles.permissionsModal.errorLoad')
        )
        setPermissionsModalLoading(false)
      }
      // role permissions are loaded by useEffect via refreshRolePermissions
    },
    [tAdmin]
  )

  const refreshRolePermissions = useCallback(async () => {
    if (!managePermissionsRole) return
    setPermissionsModalLoading(true)
    try {
      const res = await getRolePermissions(
        managePermissionsRole.code,
        scopeFilter || undefined
      )
      setRolePermissions(res.permissions)
    } catch {
      setPermissionsModalError(
        tAdmin('administration.settings.roles.permissionsModal.errorLoad')
      )
    } finally {
      setPermissionsModalLoading(false)
    }
  }, [managePermissionsRole, scopeFilter, tAdmin])

  useEffect(() => {
    if (!managePermissionsRole) return
    void refreshRolePermissions()
  }, [managePermissionsRole, scopeFilter, refreshRolePermissions])

  const handleAssignPermission = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!managePermissionsRole || !assignPermissionCode.trim()) return
    setPermissionsModalError(null)
    setPermissionsModalSuccess(null)
    setSubmitting(true)
    try {
      await assignRolePermission(managePermissionsRole.code, {
        permissionCode: assignPermissionCode,
        scope: assignScope as 'all' | 'own' | 'site' | 'team'
      })
      setPermissionsModalSuccess(
        tAdmin('administration.settings.roles.permissionsModal.assignSuccess')
      )
      setAssignPermissionCode('')
      // Update list locally instead of refetching the whole modal
      const catalogEntry = allPermissionsCatalog.find(
        (p) => p.code === assignPermissionCode
      )
      setRolePermissions((prev) => [
        ...prev,
        {
          permissionId: catalogEntry?.id ?? assignPermissionCode,
          permissionCode: assignPermissionCode,
          permissionLabel: catalogEntry?.label ?? assignPermissionCode,
          scope: assignScope
        }
      ])
    } catch {
      setPermissionsModalError(
        tAdmin('administration.settings.roles.permissionsModal.errorAssign')
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleRemovePermission = async (item: RolePermissionItem) => {
    if (!managePermissionsRole) return
    setPermissionsModalError(null)
    setPermissionsModalSuccess(null)
    setSubmitting(true)
    try {
      await removeRolePermission(
        managePermissionsRole.code,
        item.permissionCode
      )
      setPermissionsModalSuccess(
        tAdmin('administration.settings.roles.permissionsModal.removeSuccess')
      )
      // Update list locally instead of refetching the whole modal
      setRolePermissions((prev) =>
        prev.filter((p) => p.permissionCode !== item.permissionCode)
      )
    } catch {
      setPermissionsModalError(
        tAdmin('administration.settings.roles.permissionsModal.errorRemove')
      )
    } finally {
      setSubmitting(false)
    }
  }

  const canManageRolePermissions =
    userRoleLevel >= 10 &&
    managePermissionsRole != null &&
    (managePermissionsRole.level ?? 0) < userRoleLevel

  const rolePermissionsByModule = useMemo(() => {
    const map = new Map<string, RolePermissionItem[]>()
    for (const item of rolePermissions) {
      const moduleKey = item.permissionCode.split('.')[0] ?? 'other'
      const list = map.get(moduleKey) ?? []
      list.push(item)
      map.set(moduleKey, list)
    }
    return Array.from(map.entries()).sort(([a], [b]) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' })
    )
  }, [rolePermissions])

  const availablePermissionsByModule = useMemo(() => {
    const available = allPermissionsCatalog.filter(
      (p) => !rolePermissions.some((rp) => rp.permissionCode === p.code)
    )
    const map = new Map<string, typeof available>()
    for (const p of available) {
      const moduleKey = p.code.split('.')[0] ?? 'other'
      const list = map.get(moduleKey) ?? []
      list.push(p)
      map.set(moduleKey, list)
    }
    return Array.from(map.entries()).sort(([a], [b]) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' })
    )
  }, [allPermissionsCatalog, rolePermissions])

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          role="alert"
        >
          {error}
        </div>
      )}
      {success && (
        <div
          className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800"
          role="status"
        >
          {success}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-zinc-900">
          {tAdmin('administration.settings.roles.title')}
        </h2>
        <button
          type="button"
          onClick={() => {
            setCreateOpen(true)
            setCreateErrors({})
            setCreateForm({ code: '', label: '' })
          }}
          className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          {tAdmin('administration.settings.roles.create')}
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
      ) : roles.length === 0 ? (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600">
          {tAdmin('administration.settings.roles.empty')}
        </p>
      ) : (
        <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white">
          {roles
            .slice()
            .sort((a, b) => {
              // sort by level desc (highest first)
              if (b.level !== a.level) return b.level - a.level
              // then A-Z by label
              return a.label.localeCompare(b.label, undefined, {
                sensitivity: 'base'
              })
            })
            .map((role) => {
              const translatedLabel = tAdmin(
                `administration.permissionsDashboard.roles.${role.code}`
              )
              const finalLabel =
                translatedLabel ===
                `administration.permissionsDashboard.roles.${role.code}`
                  ? role.label
                  : translatedLabel

              return (
                <li
                  key={role.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                >
                  <div>
                    <span className="font-medium text-zinc-900">
                      {finalLabel}
                    </span>
                    <span className="ml-2 text-sm text-zinc-500">
                      ({role.code})
                    </span>
                    {role.isSystem && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                        {tAdmin('administration.settings.roles.isSystem')}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openManagePermissions(role)}
                      className="rounded border border-zinc-300 px-2 py-1 text-sm text-zinc-700 hover:bg-zinc-50"
                    >
                      {tAdmin(
                        'administration.settings.roles.managePermissions'
                      )}
                    </button>
                    {!role.isSystem && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEdit(role)}
                          className="rounded border border-zinc-300 px-2 py-1 text-sm text-zinc-700 hover:bg-zinc-50"
                        >
                          {tAdmin('administration.settings.roles.edit')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteRoleItem(role)}
                          className="rounded border border-red-200 px-2 py-1 text-sm text-red-700 hover:bg-red-50"
                        >
                          {tAdmin('administration.settings.roles.delete')}
                        </button>
                      </>
                    )}
                  </div>
                </li>
              )
            })}
        </ul>
      )}

      {/* Create modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-role-title"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-4 shadow-lg">
            <h3 id="create-role-title" className="text-lg font-semibold">
              {tAdmin('administration.settings.roles.create')}
            </h3>
            <form
              onSubmit={handleCreateSubmit}
              className="mt-4 flex flex-col gap-3"
            >
              <div>
                <label
                  htmlFor="create-code"
                  className="block text-sm font-medium text-zinc-700"
                >
                  {tAdmin('administration.settings.roles.code')}
                </label>
                <input
                  id="create-code"
                  type="text"
                  value={createForm.code}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, code: e.target.value }))
                  }
                  className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                  placeholder="ex: editor"
                />
                {createErrors.code && (
                  <p className="mt-1 text-xs text-red-600">
                    {tAdmin(createErrors.code)}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="create-label"
                  className="block text-sm font-medium text-zinc-700"
                >
                  {tAdmin('administration.settings.roles.label')}
                </label>
                <input
                  id="create-label"
                  type="text"
                  value={createForm.label}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      label: e.target.value
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                />
                {createErrors.label && (
                  <p className="mt-1 text-xs text-red-600">
                    {tAdmin(createErrors.label)}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded border border-zinc-300 px-3 py-2 text-sm"
                >
                  {tAdmin('administration.settings.roles.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {tAdmin('administration.settings.roles.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-role-title"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-4 shadow-lg">
            <h3 id="edit-role-title" className="text-lg font-semibold">
              {tAdmin('administration.settings.roles.edit')} — {editRole.code}
            </h3>
            <form
              onSubmit={handleEditSubmit}
              className="mt-4 flex flex-col gap-3"
            >
              <div>
                <label
                  htmlFor="edit-label"
                  className="block text-sm font-medium text-zinc-700"
                >
                  {tAdmin('administration.settings.roles.label')}
                </label>
                <input
                  id="edit-label"
                  type="text"
                  value={editForm.label}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, label: e.target.value }))
                  }
                  className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                />
                {editErrors.label && (
                  <p className="mt-1 text-xs text-red-600">
                    {tAdmin(editErrors.label)}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditRole(null)}
                  className="rounded border border-zinc-300 px-3 py-2 text-sm"
                >
                  {tAdmin('administration.settings.roles.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {tAdmin('administration.settings.roles.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteRoleItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-role-title"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-4 shadow-lg">
            <h3
              id="delete-role-title"
              className="text-lg font-semibold text-zinc-900"
            >
              {tAdmin('administration.settings.roles.delete')}
            </h3>
            <p className="mt-2 text-sm text-zinc-600">
              {tAdmin('administration.settings.roles.confirmDelete', {
                label: deleteRoleItem.label,
                code: deleteRoleItem.code
              })}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteRoleItem(null)}
                className="rounded border border-zinc-300 px-3 py-2 text-sm"
              >
                {tAdmin('administration.settings.roles.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteConfirm()}
                disabled={submitting}
                className="rounded bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {tAdmin('administration.settings.roles.deleteAction')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manage permissions modal */}
      {managePermissionsRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-permissions-title"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-zinc-200 bg-white p-4 shadow-lg">
            <h3
              id="manage-permissions-title"
              className="text-lg font-semibold text-zinc-900"
            >
              {tAdmin('administration.settings.roles.permissionsModal.title')} —{' '}
              {managePermissionsRole.label} ({managePermissionsRole.code})
            </h3>

            {!canManageRolePermissions && (
              <p className="mt-2 rounded bg-amber-50 p-2 text-sm text-amber-800">
                {tAdmin(
                  'administration.settings.roles.permissionsModal.onlySuperAdmin'
                )}
              </p>
            )}

            <div className="mt-4">
              <label className="block text-sm font-medium text-zinc-700">
                {tAdmin(
                  'administration.settings.roles.permissionsModal.scopeFilter'
                )}
              </label>
              <select
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value)}
                className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
              >
                <option value="">
                  {tAdmin(
                    'administration.settings.roles.permissionsModal.scopeFilterNone'
                  )}
                </option>
                <option value="all">
                  {tAdmin(
                    'administration.settings.roles.permissionsModal.scopeAll'
                  )}
                </option>
                <option value="own">
                  {tAdmin(
                    'administration.settings.roles.permissionsModal.scopeOwn'
                  )}
                </option>
                <option value="site">
                  {tAdmin(
                    'administration.settings.roles.permissionsModal.scopeSite'
                  )}
                </option>
                <option value="team">
                  {tAdmin(
                    'administration.settings.roles.permissionsModal.scopeTeam'
                  )}
                </option>
              </select>
            </div>

            {permissionsModalError && (
              <p className="mt-2 text-sm text-red-600" role="alert">
                {permissionsModalError}
              </p>
            )}
            {permissionsModalSuccess && (
              <p className="mt-2 text-sm text-green-600" role="status">
                {permissionsModalSuccess}
              </p>
            )}

            <div className="mt-4">
              <h4 className="text-sm font-medium text-zinc-700">
                {tAdmin(
                  'administration.settings.roles.permissionsModal.assigned'
                )}
              </h4>
              {permissionsModalLoading ? (
                <p className="mt-2 text-sm text-zinc-500">
                  {tUi('ui.loading')}
                </p>
              ) : rolePermissions.length === 0 ? (
                <p className="mt-2 text-sm text-zinc-500">—</p>
              ) : (
                <div className="mt-2 space-y-3">
                  {rolePermissionsByModule.map(([moduleKey, items]) => (
                    <div key={moduleKey}>
                      <h5 className="mb-1 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
                        {tAdmin(
                          'administration.permissionsDashboard.module.' +
                            moduleKey,
                          {
                            defaultValue:
                              moduleKey.charAt(0).toUpperCase() +
                              moduleKey.slice(1)
                          }
                        )}
                      </h5>
                      <ul className="space-y-1">
                        {items.map((item) => (
                          <li
                            key={item.permissionId}
                            className="flex items-center justify-between rounded border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm"
                          >
                            <span>
                              {tAdmin(
                                'administration.permissionsDashboard.permissions.' +
                                  item.permissionCode.replace(/\./g, '_'),
                                { defaultValue: item.permissionLabel }
                              )}{' '}
                              ({item.permissionCode}) — {item.scope}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleRemovePermission(item)}
                              disabled={!canManageRolePermissions || submitting}
                              className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {tAdmin(
                                'administration.settings.roles.permissionsModal.remove'
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {canManageRolePermissions && (
              <form
                onSubmit={handleAssignPermission}
                className="mt-4 flex flex-col gap-3 rounded border border-zinc-200 bg-zinc-50 p-3"
              >
                <h4 className="text-sm font-medium text-zinc-700">
                  {tAdmin(
                    'administration.settings.roles.permissionsModal.assign'
                  )}
                </h4>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600">
                      {tAdmin(
                        'administration.settings.roles.permissionsModal.selectPermission'
                      )}
                    </label>
                    <select
                      value={assignPermissionCode}
                      onChange={(e) => setAssignPermissionCode(e.target.value)}
                      className="mt-1 w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
                    >
                      <option value="">
                        —{' '}
                        {tAdmin(
                          'administration.settings.roles.permissionsModal.selectPermission'
                        )}
                      </option>
                      {availablePermissionsByModule.map(
                        ([moduleKey, perms]) => (
                          <optgroup key={moduleKey} label={moduleKey}>
                            {perms.map((p) => (
                              <option key={p.id} value={p.code}>
                                {tAdmin(
                                  'administration.permissionsDashboard.permissions.' +
                                    p.code.replace(/\./g, '_'),
                                  { defaultValue: p.label }
                                )}{' '}
                                ({p.code})
                              </option>
                            ))}
                          </optgroup>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-600">
                      {tAdmin(
                        'administration.settings.roles.permissionsModal.selectScope'
                      )}
                    </label>
                    <select
                      value={assignScope}
                      onChange={(e) => setAssignScope(e.target.value)}
                      className="mt-1 w-full rounded-md border border-zinc-300 px-2 py-1.5 text-sm"
                    >
                      <option value="all">
                        {tAdmin(
                          'administration.settings.roles.permissionsModal.scopeAll'
                        )}
                      </option>
                      <option value="own">
                        {tAdmin(
                          'administration.settings.roles.permissionsModal.scopeOwn'
                        )}
                      </option>
                      <option value="site">
                        {tAdmin(
                          'administration.settings.roles.permissionsModal.scopeSite'
                        )}
                      </option>
                      <option value="team">
                        {tAdmin(
                          'administration.settings.roles.permissionsModal.scopeTeam'
                        )}
                      </option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={submitting || !assignPermissionCode.trim()}
                  className="w-fit rounded bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {tAdmin(
                    'administration.settings.roles.permissionsModal.assign'
                  )}
                </button>
              </form>
            )}

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setManagePermissionsRole(null)
                  setPermissionsModalError(null)
                  setPermissionsModalSuccess(null)
                }}
                className="rounded border border-zinc-300 px-3 py-2 text-sm"
              >
                {tAdmin('administration.settings.roles.permissionsModal.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
