'use client'

import { useEffect } from 'react'
import { useParams, usePathname, useRouter } from 'next/navigation'

import { useSession } from '@/lib/auth-client'
import { useT } from '@/i18n/client'
import { getRequiredRolesForPath, hasRequiredRoles } from '@/lib/route-guard'
import { useUserRoles } from '@/lib/use-user-roles'

type RequireRolesGuardProps = {
  children: React.ReactNode
  /** If set, use these roles instead of deriving from path. Used by layout. */
  requiredRoles?: string[]
}

/**
 * Redirects to login when not authenticated, or to home when authenticated
 * but missing required roles for the current path (e.g. /bo requires admin).
 */
export function RequireRolesGuard({
  children,
  requiredRoles: requiredRolesProp
}: RequireRolesGuardProps) {
  const router = useRouter()
  const params = useParams<{ lng?: string }>()
  const pathname = usePathname()
  const { data: session, isPending: sessionPending } = useSession()
  const homePath = params?.lng ? `/${params.lng}` : '/'
  const { roles, isPending: rolesPending } = useUserRoles(!!session)
  const tUi = useT('ui')

  const requiredRoles =
    requiredRolesProp ?? getRequiredRolesForPath(pathname ?? '')

  useEffect(() => {
    if (sessionPending) return
    if (!session) {
      const current = pathname ?? ''
      const search = current ? `?next=${encodeURIComponent(current)}` : ''
      const loginPath = homePath === '/' ? '/login' : `${homePath}/login`
      router.replace(`${loginPath}${search}`)
      return
    }
    if (!requiredRoles || requiredRoles.length === 0) return
    if (rolesPending) return
    if (!hasRequiredRoles(roles, requiredRoles)) {
      router.replace(homePath)
    }
  }, [
    session,
    sessionPending,
    roles,
    rolesPending,
    requiredRoles,
    pathname,
    homePath,
    router
  ])

  if (sessionPending || !session) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
      </div>
    )
  }

  if (requiredRoles && requiredRoles.length > 0 && rolesPending) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center p-4">
        <p className="text-sm text-zinc-500">{tUi('ui.loading')}</p>
      </div>
    )
  }

  if (
    requiredRoles &&
    requiredRoles.length > 0 &&
    !hasRequiredRoles(roles, requiredRoles)
  ) {
    if (
      typeof window !== 'undefined' &&
      process.env.NODE_ENV === 'development'
    ) {
      console.warn(
        '[RequireRolesGuard] Access denied: user roles',
        roles,
        'required (at least one of)',
        requiredRoles
      )
    }
    return null
  }

  return <>{children}</>
}
