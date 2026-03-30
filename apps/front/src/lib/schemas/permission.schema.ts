import { z } from 'zod'

const PERMISSION_ACTIONS = ['create', 'read', 'update', 'delete'] as const

export const PERMISSION_SCHEMA_KEYS = {
  codeRequired: 'administration.settings.permissions.codeRequired',
  codeFormat: 'administration.settings.permissions.codeFormat',
  labelRequired: 'administration.settings.permissions.labelRequired'
} as const

export const permissionCodeSchema = z
  .string()
  .min(1, PERMISSION_SCHEMA_KEYS.codeRequired)
  .max(128)
  .trim()
  .refine((s) => {
    const parts = s.split('.')
    if (parts.length !== 2) return false
    const action = parts[1]
    return (
      action !== undefined &&
      (PERMISSION_ACTIONS as readonly string[]).includes(action)
    )
  }, PERMISSION_SCHEMA_KEYS.codeFormat)
  .transform((s) => {
    const [module, action] = s.split('.')
    return `${module!.toLowerCase()}.${action!}`
  })

export const createPermissionFormSchema = z.object({
  code: permissionCodeSchema,
  label: z.string().min(1, PERMISSION_SCHEMA_KEYS.labelRequired).max(255).trim()
})

export const updatePermissionFormSchema = z.object({
  label: z.string().min(1, PERMISSION_SCHEMA_KEYS.labelRequired).max(255).trim()
})

export type CreatePermissionFormValues = z.infer<
  typeof createPermissionFormSchema
>
export type UpdatePermissionFormValues = z.infer<
  typeof updatePermissionFormSchema
>
