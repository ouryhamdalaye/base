export const SCOPE_ORDER = ['all', 'own', 'site', 'team'] as const;

export type PermissionScope = (typeof SCOPE_ORDER)[number];

export type RbacSnapshotPayload = {
  sub: string;
  role: string | null;
  roles: string[];
  /** Max level among the user's roles (for hierarchy checks). */
  roleLevel: number;
  permissions: Record<string, PermissionScope>;
  permVersion: number;
  iat?: number;
  exp?: number;
};

export function hasEnoughScope(
  granted: PermissionScope,
  required: PermissionScope,
): boolean {
  return SCOPE_ORDER.indexOf(granted) >= SCOPE_ORDER.indexOf(required);
}
