import { z } from 'zod'

export const addUserRoleFormSchema = z.object({
  roleId: z.string().uuid('Invalid role selection')
})
export type AddUserRoleFormValues = z.infer<typeof addUserRoleFormSchema>
