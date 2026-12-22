import { z } from 'zod'

export const projectStatuses = ['planned', 'in-progress', 'done'] as const
export const projectColors = ['pink', 'coral', 'amber', 'teal', 'blue', 'violet'] as const

export type ProjectStatus = (typeof projectStatuses)[number]
export type ProjectColor = (typeof projectColors)[number]

const project = z.object({
  name: z.string().trim().min(1, 'Give the project a name').max(80),
  summary: z.string().trim().max(500),
  color: z.enum(projectColors),
  status: z.enum(projectStatuses),
  leadId: z.string().min(1).nullable(),
  dueOn: z.iso.date().nullable(),
})

export const updateProjectInput = project.partial()
export const createProjectInput = updateProjectInput.extend({ name: project.shape.name })

export type CreateProjectInput = z.input<typeof createProjectInput>
export type UpdateProjectInput = z.infer<typeof updateProjectInput>
