import { z } from 'zod';

import type { PermissionScope } from '../../auth/rbac.types';

const scopeSchema = z.enum([
  'all',
  'own',
  'site',
  'team',
]) as z.ZodType<PermissionScope>;

export const assignRolePermissionSchema = z.object({
  permissionCode: z.string().min(1).max(128).trim(),
  scope: scopeSchema,
});
export type AssignRolePermissionInput = z.infer<
  typeof assignRolePermissionSchema
>;
