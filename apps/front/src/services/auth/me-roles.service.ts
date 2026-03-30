import { getApiJson } from '@/services/http/http-client'

export type MeRolesResponse = {
  roles: string[]
  roleLevel: number
}

/**
 * Uses the same API client as admin routes (sends Bearer token from session)
 * to avoid cookie domain issues through Next.js rewrites.
 */
export async function getCurrentUserRoles(): Promise<string[]> {
  const data = await getApiJson<MeRolesResponse>('me/roles', {
    headers: {
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache'
    }
  })
  return data.roles ?? []
}

export async function getCurrentUserRoleLevel(): Promise<number> {
  const data = await getApiJson<MeRolesResponse>('me/roles', {
    headers: {
      'Cache-Control': 'no-cache',
      Pragma: 'no-cache'
    }
  })
  return data.roleLevel ?? 0
}
