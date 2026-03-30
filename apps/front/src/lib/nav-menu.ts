/**
 * Role codes that control visibility of nav menu links.
 * - dashboard: gestion courante (staff, accountant, admin, super_admin).
 * - administration: gestion rôles/permissions (super_admin, admin only).
 */
export const NAV_ROLES = {
  dashboard: ['super_admin', 'admin', 'staff', 'accountant'],
  administration: ['super_admin', 'admin']
} as const

export type NavLinkId = keyof typeof NAV_ROLES | 'profile' | 'logout'

/**
 * Returns whether the given nav link should be shown for the current user roles.
 * - profile, logout: always true (call only when user is logged in).
 * - dashboard / administration: true if user has one of the required roles.
 */
export function canShowNavLink(linkId: NavLinkId, roles: string[]): boolean {
  if (linkId === 'profile' || linkId === 'logout') return true
  const requiredRoles = NAV_ROLES[linkId as keyof typeof NAV_ROLES]
  if (!requiredRoles) return true
  return requiredRoles.some((role) => roles.includes(role))
}
