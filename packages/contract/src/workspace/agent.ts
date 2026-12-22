import { z } from 'zod'

export const createAgentInput = z.object({
  name: z.string().trim().min(1, 'Give the agent a name').max(60),
  purpose: z.string().trim().max(200).default(''),
})

export const updateAgentInput = z.object({
  name: createAgentInput.shape.name.optional(),
  purpose: z.string().trim().max(200).optional(),
})

export type CreateAgentInput = z.input<typeof createAgentInput>
export type UpdateAgentInput = z.infer<typeof updateAgentInput>
