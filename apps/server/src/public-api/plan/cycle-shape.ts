import type { cycle } from '@tracker/database'
import { z } from 'zod'
import { day, formatMoment, id, moment } from '../request/shapes.ts'

const finalCount = z.number().int().nullable().describe('Null until the cycle is finished')

export const cycleShape = z
  .object({
    id,
    teamId: id,
    number: z.number().int(),
    startsOn: day,
    endsOn: day,
    finishedAt: moment.nullable(),
    issueCount: finalCount,
    doneCount: finalCount,
  })
  .meta({ id: 'Cycle' })

export function showCycle(row: typeof cycle.$inferSelect): z.input<typeof cycleShape> {
  const counts = row.finishedAt ? {} : { issueCount: null, doneCount: null }
  return { ...row, finishedAt: formatMoment(row.finishedAt), ...counts }
}
