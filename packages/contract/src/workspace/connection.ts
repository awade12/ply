import { z } from 'zod'

export const allowAppInput = z.object({
  request: z
    .string()
    .min(1)
    .max(8000)
    .regex(/^[\w-]+$/),
  organizationId: z.string().min(1),
  isAllowed: z.boolean(),
})

export type AllowAppInput = z.infer<typeof allowAppInput>

export const createKeyInput = z.object({
  name: z.string().trim().min(1, 'Give the key a name').max(40),
})

export type CreateKeyInput = z.input<typeof createKeyInput>
