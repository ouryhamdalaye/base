import {
  deleteApiJson,
  getApiJson,
  patchApiJson,
  postApiJson
} from '@/services/http/http-client'

export type RoleListItem = {
  id: string
  code: string
  label: string
  isSystem: boolean
  level: number
  createdAt: string
  updatedAt: string
}

export type RoleListResponse = { roles: RoleListItem[] }

export async function getRoles(): Promise<RoleListItem[]> {
  const data = await getApiJson<RoleListResponse>('admin/roles')
  return data.roles ?? []
}

export async function createRole(body: {
  code: string
  label: string
}): Promise<RoleListItem> {
  return postApiJson<RoleListItem, { code: string; label: string }>(
    'admin/roles',
    body
  )
}

export async function updateRole(
  code: string,
  body: { label: string }
): Promise<RoleListItem> {
  return patchApiJson<RoleListItem, { label: string }>(
    `admin/roles/${encodeURIComponent(code)}`,
    body
  )
}

export async function deleteRole(code: string): Promise<{ deleted: true }> {
  return deleteApiJson<{ deleted: true }>(
    `admin/roles/${encodeURIComponent(code)}`
  )
}

// --- Role permissions (assign/remove; only super_admin on backend)

export type RolePermissionItem = {
  permissionId: string
  permissionCode: string
  permissionLabel: string
  scope: string
}

export type RolePermissionsResponse = {
  roleCode: string
  permissions: RolePermissionItem[]
}

export async function getRolePermissions(
  roleCode: string,
  scope?: string
): Promise<RolePermissionsResponse> {
  const params = scope ? `?scope=${encodeURIComponent(scope)}` : ''
  return getApiJson<RolePermissionsResponse>(
    `admin/roles/${encodeURIComponent(roleCode)}/permissions${params}`
  )
}

export async function assignRolePermission(
  roleCode: string,
  body: { permissionCode: string; scope: string }
): Promise<RolePermissionItem> {
  return postApiJson<
    RolePermissionItem,
    { permissionCode: string; scope: string }
  >(`admin/roles/${encodeURIComponent(roleCode)}/permissions`, body)
}

export async function removeRolePermission(
  roleCode: string,
  permissionCode: string
): Promise<{ removed: true }> {
  return deleteApiJson<{ removed: true }>(
    `admin/roles/${encodeURIComponent(roleCode)}/permissions/${encodeURIComponent(permissionCode)}`
  )
}
