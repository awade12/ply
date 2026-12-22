import { z } from 'zod'

const chosen = z.string().max(100).optional()

export const viewFilters = z.object({
  layout: z.enum(['list', 'board']).optional(),
  scope: z.enum(['all', 'active', 'backlog']).optional(),
  holder: chosen,
  project: chosen,
  label: chosen,
  due: chosen,
})

export const createViewInput = z.object({
  name: z.string().trim().min(1, 'Give the view a name').max(60),
  filters: viewFilters,
})

export const updateViewInput = createViewInput.partial()

export type ViewFilters = z.infer<typeof viewFilters>
export type CreateViewInput = z.infer<typeof createViewInput>
export type UpdateViewInput = z.infer<typeof updateViewInput>
