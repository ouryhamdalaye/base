/**
 * Required roles per path prefix. First matching entry wins (more specific first).
 * - /bo/administration: super_admin, admin only (gestion rôles/permissions).
 * - /bo (dashboard, etc.): super_admin, admin, staff, accountant (gestion courante).
 */
export const ROUTE_REQUIRED_ROLES: Array<{
  pathPrefix: string
  roles: string[]
}> = [
  { pathPrefix: '/bo/administration', roles: ['super_admin', 'admin'] },
  { pathPrefix: '/bo', roles: ['super_admin', 'admin', 'staff', 'accountant'] }
]

/**
 * Returns the required roles for the given path, or null if no role required.
 */
export function getRequiredRolesForPath(pathname: string): string[] | null {
  const normalized = pathname.replace(/^\/[^/]+/, '') // strip locale e.g. /fr/bo -> /bo
  for (const { pathPrefix, roles } of ROUTE_REQUIRED_ROLES) {
    if (normalized === pathPrefix || normalized.startsWith(pathPrefix + '/')) {
      return roles.length > 0 ? roles : null
    }
  }
  return null
}

/**
 * User has access if they have at least ONE of the required roles (OR, not AND).
 * Example: requiredRoles = ['super_admin', 'admin'], userRoles = ['super_admin'] → true.
 */
export function hasRequiredRoles(
  userRoles: string[],
  requiredRoles: string[]
): boolean {
  return requiredRoles.some((role) => userRoles.includes(role))
}
