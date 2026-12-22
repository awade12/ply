import { z } from 'zod'
import { projectColors } from './project.ts'

export const createLabelInput = z.object({
  name: z.string().trim().min(1, 'Give the label a name').max(40),
  color: z.enum(projectColors),
})

export const updateLabelInput = createLabelInput.partial()

export type CreateLabelInput = z.infer<typeof createLabelInput>
export type UpdateLabelInput = z.infer<typeof updateLabelInput>
