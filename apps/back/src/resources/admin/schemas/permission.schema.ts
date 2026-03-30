import { z } from 'zod';

/** i18n keys for validation messages (admin.settings.permissions.*). Frontend translates when displaying. */
export const PERMISSION_SCHEMA_KEYS = {
  codeRequired: 'settings.permissions.codeRequired',
  codeFormat: 'settings.permissions.codeFormat',
  labelRequired: 'settings.permissions.labelRequired',
} as const;

const PERMISSION_ACTIONS = ['create', 'read', 'update', 'delete'] as const;
export const permissionActionEnum = z.enum(PERMISSION_ACTIONS);
export type PermissionAction = z.infer<typeof permissionActionEnum>;

export const createPermissionSchema = z.object({
  code: z
    .string()
    .min(1, PERMISSION_SCHEMA_KEYS.codeRequired)
    .max(128)
    .trim()
    .refine((s) => {
      const parts = s.split('.');
      if (parts.length !== 2) return false;
      return PERMISSION_ACTIONS.includes(parts[1] as PermissionAction);
    }, PERMISSION_SCHEMA_KEYS.codeFormat)
    .transform((s) => {
      const [module, action] = s.split('.');
      return `${module!.toLowerCase()}.${action!}`;
    }),
  label: z
    .string()
    .min(1, PERMISSION_SCHEMA_KEYS.labelRequired)
    .max(255)
    .trim(),
});
export type CreatePermissionInput = z.infer<typeof createPermissionSchema>;

export const updatePermissionSchema = z.object({
  label: z
    .string()
    .min(1, PERMISSION_SCHEMA_KEYS.labelRequired)
    .max(255)
    .trim(),
});
export type UpdatePermissionInput = z.infer<typeof updatePermissionSchema>;
