import { z } from 'zod'

/** i18n keys for error messages (admin.settings.roles.*). Translate when displaying. */
export const ROLE_SCHEMA_KEYS = {
  roleCodeRequired: 'administration.settings.roles.codeRequired',
  roleCodeFormat: 'administration.settings.roles.codeFormat',
  roleLabelRequired: 'administration.settings.roles.labelRequired'
} as const

export const roleCodeSchema = z
  .string()
  .min(1, ROLE_SCHEMA_KEYS.roleCodeRequired)
  .max(128)
  .transform((s) => s.trim().toLowerCase())
  .refine((s) => /^[a-z][a-z0-9_]*$/.test(s), ROLE_SCHEMA_KEYS.roleCodeFormat)

export const createRoleFormSchema = z.object({
  code: roleCodeSchema,
  label: z.string().min(1, ROLE_SCHEMA_KEYS.roleLabelRequired).max(255).trim()
})

export const updateRoleFormSchema = z.object({
  label: z.string().min(1, ROLE_SCHEMA_KEYS.roleLabelRequired).max(255).trim()
})

export type CreateRoleFormValues = z.infer<typeof createRoleFormSchema>
export type UpdateRoleFormValues = z.infer<typeof updateRoleFormSchema>
