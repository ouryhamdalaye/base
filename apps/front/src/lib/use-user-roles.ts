'use client'

import { useEffect, useState } from 'react'

import { getCurrentUserRoles } from '@/services/auth/me-roles.service'

/**
 * Fetches the current user's roles. Only runs when enabled is true (e.g. when session exists).
 */
export function useUserRoles(enabled: boolean): {
  roles: string[]
  isPending: boolean
} {
  const [roles, setRoles] = useState<string[]>([])
  const [isPending, setIsPending] = useState(true)

  useEffect(() => {
    if (!enabled) {
      setRoles([])
      // Keep pending=true until the next enabled fetch starts/finishes.
      // This avoids a transient "roles=[] + pending=false" frame when session flips to true.
      setIsPending(true)
      return
    }
    let cancelled = false
    setIsPending(true)
    getCurrentUserRoles()
      .then((data) => {
        if (!cancelled) setRoles(data)
      })
      .catch(() => {
        if (!cancelled) setRoles([])
      })
      .finally(() => {
        if (!cancelled) setIsPending(false)
      })
    return () => {
      cancelled = true
    }
  }, [enabled])

  return { roles, isPending }
}
