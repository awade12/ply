import { z } from 'zod'

const teamName = z.string().trim().min(1, 'Give the team a name').max(60)
const stuckAfterDays = z.number().int().min(1).max(60).nullable()

export const createTeamInput = z.object({
  organizationId: z.string().min(1),
  name: teamName,
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9]{1,4}$/, 'Use 2 to 5 letters or numbers, starting with a letter'),
  stuckAfterDays: stuckAfterDays.default(5),
})

export const maxRoadmapName = 40

const roadmapName = z
  .string()
  .trim()
  .toLowerCase()
  .max(maxRoadmapName)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use letters, numbers and dashes for the link')

export const updateTeamInput = z
  .object({
    name: teamName,
    stuckAfterDays,
    hasCycles: z.boolean(),
    hasSort: z.boolean(),
    hasRecap: z.boolean(),
    hasRoadmap: z.boolean(),
    isRoadmapPublic: z.boolean(),
    roadmapName,
  })
  .partial()

export const updateWorkspaceInput = z.object({
  name: z.string().trim().min(1, 'Give the workspace a name').max(60),
})

export type UpdateTeamInput = z.infer<typeof updateTeamInput>
export type UpdateWorkspaceInput = z.infer<typeof updateWorkspaceInput>
export type CreateTeamInput = z.input<typeof createTeamInput>
