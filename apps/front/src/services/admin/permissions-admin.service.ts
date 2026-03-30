import { getApiJson, patchApiJson } from '@/services/http/http-client'

export type RoleItem = { code: string; label: string }
export type PermissionItem = { code: string; label: string }

export type PermissionMatrixCell = {
  code: string
  label: string
  scope: 'own' | 'team' | 'site' | 'all'
  allowed: boolean
  source: 'role' | 'none'
}

export type PermissionMatrixUser = {
  userId: number
  email: string
  name: string | null
  firstname: string | null
  label: string
  roles: string[]
  hasPublicUserId: boolean
  hasInitialRole: boolean
  permissions: PermissionMatrixCell[]
}

export type PermissionsMatrixResponse = {
  roles: RoleItem[]
  permissions: PermissionItem[]
  usersWithoutPublicIdCount: number
  usersWithoutRoleCount: number
  users: PermissionMatrixUser[]
}

type ToggleUserRoleResult = {
  ok: boolean
  code?:
    | 'INVALID_INPUT'
    | 'USER_NOT_FOUND'
    | 'ROLE_NOT_FOUND'
    | 'MISSING_INITIAL_ROLE'
    | 'TOGGLE_FAILED'
  message?: string
}

export async function getPermissionsMatrix(): Promise<PermissionsMatrixResponse> {
  return getApiJson<PermissionsMatrixResponse>('admin/permissions/matrix')
}

export async function toggleUserRole(input: {
  userId: number
  roleCode: string
  enabled: boolean
}): Promise<ToggleUserRoleResult> {
  return patchApiJson<ToggleUserRoleResult, { enabled: boolean }>(
    `admin/users/${input.userId}/roles/${encodeURIComponent(input.roleCode)}`,
    { enabled: input.enabled }
  )
}
