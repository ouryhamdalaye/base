import { z } from 'zod';

const codeSchema = z
  .string()
  .min(1, 'Code is required')
  .max(128)
  .transform((s) => s.trim().toLowerCase())
  .refine(
    (s) => /^[a-z][a-z0-9_]*$/.test(s),
    'Code must start with a letter and contain only lowercase letters, numbers and underscore',
  );

export const createRoleSchema = z.object({
  code: codeSchema,
  label: z.string().min(1, 'Label is required').max(255).trim(),
});
export type CreateRoleInput = z.infer<typeof createRoleSchema>;

export const updateRoleSchema = z.object({
  label: z.string().min(1, 'Label is required').max(255).trim(),
});
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
