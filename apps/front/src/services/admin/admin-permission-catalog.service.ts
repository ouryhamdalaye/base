import {
  deleteApiJson,
  getApiJson,
  patchApiJson,
  postApiJson
} from '@/services/http/http-client'

export type PermissionListItem = {
  id: string
  code: string
  label: string
  module: string
  action: string
  isSystem: boolean
  createdAt: string
  updatedAt: string
}

export type PermissionListResponse = { permissions: PermissionListItem[] }

export async function getPermissions(): Promise<PermissionListItem[]> {
  const data = await getApiJson<PermissionListResponse>(
    'admin/permission-catalog'
  )
  return data.permissions ?? []
}

export async function createPermission(body: {
  code: string
  label: string
}): Promise<PermissionListItem> {
  return postApiJson<PermissionListItem, { code: string; label: string }>(
    'admin/permission-catalog',
    body
  )
}

export async function updatePermission(
  code: string,
  body: { label: string }
): Promise<PermissionListItem> {
  return patchApiJson<PermissionListItem, { label: string }>(
    `admin/permission-catalog/${encodeURIComponent(code)}`,
    body
  )
}

export async function deletePermission(
  code: string
): Promise<{ deleted: true }> {
  return deleteApiJson<{ deleted: true }>(
    `admin/permission-catalog/${encodeURIComponent(code)}`
  )
}
