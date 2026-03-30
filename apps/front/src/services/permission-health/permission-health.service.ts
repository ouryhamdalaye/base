import { getApiJson } from '@/services/http/http-client'

export type PermissionHealthAction = {
  code: string
  scope: 'own' | 'team' | 'site' | 'all'
  label: string
  allowed: boolean
}

export type PermissionHealthResponse = {
  userId: number
  role: string | null
  roles: string[]
  permVersion: number
  actions: PermissionHealthAction[]
}

export async function getPermissionHealth(): Promise<PermissionHealthResponse> {
  return getApiJson<PermissionHealthResponse>('permission-health')
}
