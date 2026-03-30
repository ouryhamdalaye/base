'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from '@/i18n/client'

import { useT } from '@/i18n/client'
import {
  createPermissionFormSchema,
  type CreatePermissionFormValues,
  updatePermissionFormSchema,
  type UpdatePermissionFormValues
} from '@/lib/schemas/permission.schema'
import {
  createPermission,
  deletePermission,
  getPermissions,
  updatePermission,
  type PermissionListItem
} from '@/services/admin/admin-permission-catalog.service'

export function PermissionsSettingsTab() {
  const { t } = useTranslation('admin')
  const tAdmin = useT('admin')
  const tUi = useT('ui')
  const [permissions, setPermissions] = useState<PermissionListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [editPermission, setEditPermission] =
    useState<PermissionListItem | null>(null)
  const [deletePermissionItem, setDeletePermissionItem] =
    useState<PermissionListItem | null>(null)
  const [createForm, setCreateForm] = useState<CreatePermissionFormValues>({
    code: '',
    label: ''
  })
  const [editForm, setEditForm] = useState<UpdatePermissionFormValues>({
    label: ''
  })
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({})
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const loadPermissions = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setPermissions(await getPermissions())
    } catch {
      setError(tAdmin('administration.settings.permissions.errorLoad'))
    } finally {
      setLoading(false)
    }
  }, [tAdmin])

  useEffect(() => {
    void loadPermissions()
  }, [loadPermissions])

  useEffect(() => {
    if (!success && !error) return
    const tId = setTimeout(() => {
      setSuccess(null)
      setError(null)
    }, 5000)
    return () => clearTimeout(tId)
  }, [success, error])

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = createPermissionFormSchema.safeParse(createForm)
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
      await createPermission(parsed.data)
      setSuccess(tAdmin('administration.settings.permissions.created'))
      setCreateOpen(false)
      setCreateForm({ code: '', label: '' })
      await loadPermissions()
    } catch {
      setError(tAdmin('administration.settings.permissions.errorCreate'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editPermission) return
    const parsed = updatePermissionFormSchema.safeParse(editForm)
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
      await updatePermission(editPermission.code, parsed.data)
      setSuccess(tAdmin('administration.settings.permissions.updated'))
      setEditPermission(null)
      await loadPermissions()
    } catch {
      setError(tAdmin('administration.settings.permissions.errorUpdate'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletePermissionItem) return
    setSubmitting(true)
    try {
      await deletePermission(deletePermissionItem.code)
      setSuccess(tAdmin('administration.settings.permissions.deleted'))
      setDeletePermissionItem(null)
      await loadPermissions()
    } catch {
      setError(tAdmin('administration.settings.permissions.errorDelete'))
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (permission: PermissionListItem) => {
    setEditPermission(permission)
    setEditForm({ label: permission.label })
    setEditErrors({})
  }

  const sortedPermissions = [...permissions].sort((a, b) => {
    if (a.isSystem && !b.isSystem) return -1
    if (!a.isSystem && b.isSystem) return 1
    return a.code.localeCompare(b.code, undefined, { sensitivity: 'base' })
  })

  const permissionsByModule = useMemo(() => {
    const map = new Map<string, typeof sortedPermissions>()
    for (const p of sortedPermissions) {
      const moduleKey = p.code.split('.')[0] ?? 'other'
      const list = map.get(moduleKey) ?? []
      list.push(p)
      map.set(moduleKey, list)
    }
    return Array.from(map.entries()).sort(([a], [b]) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' })
    )
  }, [sortedPermissions])

  const codeHelpText = tAdmin('administration.settings.permissions.codeHelp')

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
          {tAdmin('administration.settings.permissions.title')}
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
          {tAdmin('administration.settings.permissions.create')}
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
      ) : permissions.length === 0 ? (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-600">
          {tAdmin('administration.settings.permissions.empty')}
        </p>
      ) : (
        <div className="rounded-lg border border-zinc-200 bg-white">
          {permissionsByModule.map(([moduleKey, perms]) => (
            <section
              key={moduleKey}
              className="border-b border-zinc-200 last:border-b-0"
            >
              <h3 className="bg-zinc-50 px-4 py-2 text-sm font-semibold tracking-wide text-zinc-600 uppercase">
                {tAdmin(
                  'administration.permissionsDashboard.module.' + moduleKey,
                  {
                    defaultValue:
                      moduleKey.charAt(0).toUpperCase() + moduleKey.slice(1)
                  }
                )}
              </h3>
              <ul className="divide-y divide-zinc-200">
                {perms.map((permission) => (
                  <li
                    key={permission.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                  >
                    <div>
                      <span className="font-medium text-zinc-900">
                        {tAdmin(
                          'administration.permissionsDashboard.permissions.' +
                            permission.code.replace(/\./g, '_'),
                          { defaultValue: permission.label }
                        )}
                      </span>
                      <span className="ml-2 text-sm text-zinc-500">
                        ({permission.code})
                      </span>
                      {permission.isSystem && (
                        <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                          {tAdmin(
                            'administration.settings.permissions.isSystem'
                          )}
                        </span>
                      )}
                    </div>
                    {!permission.isSystem && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(permission)}
                          className="rounded border border-zinc-300 px-2 py-1 text-sm text-zinc-700 hover:bg-zinc-50"
                        >
                          {tAdmin('administration.settings.permissions.edit')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletePermissionItem(permission)}
                          className="rounded border border-red-200 px-2 py-1 text-sm text-red-700 hover:bg-red-50"
                        >
                          {tAdmin('administration.settings.permissions.delete')}
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Create modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-permission-title"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-4 shadow-lg">
            <h3 id="create-permission-title" className="text-lg font-semibold">
              {tAdmin('administration.settings.permissions.create')}
            </h3>
            <form
              onSubmit={handleCreateSubmit}
              className="mt-4 flex flex-col gap-3"
            >
              <div>
                <label
                  htmlFor="create-permission-code"
                  className="block text-sm font-medium text-zinc-700"
                >
                  {tAdmin('administration.settings.permissions.code')}
                </label>
                <p className="mt-1 text-xs whitespace-pre-line text-zinc-500">
                  {codeHelpText}
                </p>
                <input
                  id="create-permission-code"
                  type="text"
                  value={createForm.code}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, code: e.target.value }))
                  }
                  className="mt-2 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                  placeholder="ex: user.create"
                />
                {createErrors.code && (
                  <p className="mt-1 text-xs text-red-600">
                    {tAdmin(createErrors.code)}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="create-permission-label"
                  className="block text-sm font-medium text-zinc-700"
                >
                  {tAdmin('administration.settings.permissions.label')}
                </label>
                <input
                  id="create-permission-label"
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
                  {tAdmin('administration.settings.permissions.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {tAdmin('administration.settings.permissions.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editPermission && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-permission-title"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-4 shadow-lg">
            <h3 id="edit-permission-title" className="text-lg font-semibold">
              {tAdmin('administration.settings.permissions.edit')} {'-'}
              {editPermission.code}
            </h3>
            <form
              onSubmit={handleEditSubmit}
              className="mt-4 flex flex-col gap-3"
            >
              <div>
                <label
                  htmlFor="edit-permission-code"
                  className="block text-sm font-medium text-zinc-700"
                >
                  {tAdmin('administration.settings.permissions.code')}
                </label>
                <input
                  id="edit-permission-code"
                  type="text"
                  value={editPermission.code}
                  readOnly
                  className="mt-1 w-full rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-500"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-permission-label"
                  className="block text-sm font-medium text-zinc-700"
                >
                  {tAdmin('administration.settings.permissions.label')}
                </label>
                <input
                  id="edit-permission-label"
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
                  onClick={() => setEditPermission(null)}
                  className="rounded border border-zinc-300 px-3 py-2 text-sm"
                >
                  {tAdmin('administration.settings.permissions.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {tAdmin('administration.settings.permissions.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deletePermissionItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-permission-title"
        >
          <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-4 shadow-lg">
            <h3
              id="delete-permission-title"
              className="text-lg font-semibold text-zinc-900"
            >
              {tAdmin('administration.settings.permissions.delete')}
            </h3>
            <p className="mt-2 text-sm text-zinc-600">
              {t('administration.settings.permissions.confirmDelete', {
                label: deletePermissionItem.label,
                code: deletePermissionItem.code
              })}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletePermissionItem(null)}
                className="rounded border border-zinc-300 px-3 py-2 text-sm"
              >
                {tAdmin('administration.settings.permissions.cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteConfirm()}
                disabled={submitting}
                className="rounded bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {tAdmin('administration.settings.permissions.deleteAction')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
