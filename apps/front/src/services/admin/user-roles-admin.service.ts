import {
  deleteApiJson,
  getApiJson,
  postApiJson
} from '@/services/http/http-client'

export type UserRoleItem = {
  id: string
  code: string
  label: string
}

export type UserListItem = {
  userId: number
  email: string
  name: string | null
  firstname: string | null
}

export type UserDetail = {
  userId: number
  email: string
  name: string | null
  firstname: string | null
}

export type UserRolesResponse = {
  user: UserDetail
  roles: UserRoleItem[]
}

export async function getUsers(): Promise<{ users: UserListItem[] }> {
  return getApiJson<{ users: UserListItem[] }>('admin/users')
}

export async function getUserRoles(
  userId: string | number
): Promise<UserRolesResponse> {
  const id = String(userId)
  return getApiJson<UserRolesResponse>(
    `admin/users/${encodeURIComponent(id)}/roles`
  )
}

export async function addUserRole(
  userId: string | number,
  roleId: string
): Promise<UserRolesResponse> {
  const id = String(userId)
  return postApiJson<UserRolesResponse, { roleId: string }>(
    `admin/users/${encodeURIComponent(id)}/roles`,
    { roleId }
  )
}

export async function removeUserRole(
  userId: string | number,
  roleId: string
): Promise<UserRolesResponse> {
  const id = String(userId)
  return deleteApiJson<UserRolesResponse>(
    `admin/users/${encodeURIComponent(id)}/roles/${encodeURIComponent(roleId)}`
  )
}
