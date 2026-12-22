import { z } from 'zod'

const maxWeeks = 6

export const startCycleInput = z.object({
  startsOn: z.iso.date(),
  weeks: z.number().int().min(1).max(maxWeeks),
})

export const finishCycleInput = z.object({
  today: z.iso.date(),
  leftovers: z.enum(['next-cycle', 'no-cycle']),
})

export type StartCycleInput = z.infer<typeof startCycleInput>
export type FinishCycleInput = z.infer<typeof finishCycleInput>
