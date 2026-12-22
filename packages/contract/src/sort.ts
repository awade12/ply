// Sort goes through open issues that nobody has and that aren't in a cycle, one answer at a time.
import { z } from 'zod'
import { issueStatuses } from './issue.ts'

export const sortAgainMonths = 3

export const sortChoice = z.discriminatedUnion('answer', [
  z.object({
    answer: z.literal('give'),
    holderId: z.string().min(1),
    isInCycle: z.boolean().default(false),
  }),
  z.object({ answer: z.literal('ready') }),
  z.object({ answer: z.literal('backlog') }),
  z.object({ answer: z.literal('close') }),
])

export const undoSortInput = z.object({
  savedAt: z.iso.datetime(),
  status: z.enum(issueStatuses),
  sortedAt: z.iso.datetime().nullable(),
})

export type SortChoice = z.output<typeof sortChoice>
export type UndoSortInput = z.infer<typeof undoSortInput>
