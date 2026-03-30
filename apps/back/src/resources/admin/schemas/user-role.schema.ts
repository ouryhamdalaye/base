import { z } from 'zod';

const uuidSchema = z.string().uuid('Invalid ID format');

export const addUserRoleSchema = z.object({
  roleId: uuidSchema,
});
export type AddUserRoleInput = z.infer<typeof addUserRoleSchema>;
