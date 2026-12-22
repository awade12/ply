import type { FinishCycleInput } from '@tracker/contract'
import { and, cycle, type Database, eq, isNull, issue, ne } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireCycle } from '../account/access.ts'
import { recordEvent } from '../live/record-event.ts'
import { addDays, openCycle } from './start-cycle.ts'

const dayMilliseconds = 86_400_000

export function finishCycle(
  database: Database,
  actorId: string,
  cycleId: string,
  { today, leftovers }: FinishCycleInput,
) {
  return database.transaction(async (transaction) => {
    const { cycle: before, team } = await requireCycle(transaction, cycleId, actorId)
    const place = { organizationId: team.organizationId, teamId: team.id, actorId }

    const [closed] = await transaction
      .update(cycle)
      .set({ finishedAt: new Date() })
      .where(and(eq(cycle.id, cycleId), isNull(cycle.finishedAt)))
      .returning()
    if (!closed) throw new HTTPException(409, { message: 'This cycle is already finished' })

    const inCycle = and(eq(issue.cycleId, cycleId), isNull(issue.deletedAt))
    const issueCount = await transaction.$count(issue, inCycle)
    const doneCount = await transaction.$count(issue, and(inCycle, eq(issue.status, 'done')))
    await transaction.update(cycle).set({ issueCount, doneCount }).where(eq(cycle.id, cycleId))
    await recordEvent(transaction, { ...place, kind: 'cycle-finished', detail: { cycleId } })

    const length = (Date.parse(before.endsOn) - Date.parse(before.startsOn)) / dayMilliseconds
    const next =
      leftovers === 'next-cycle'
        ? await openCycle(transaction, {
            teamId: team.id,
            startsOn: today,
            endsOn: addDays(today, length),
          })
        : null
    if (next) {
      const detail = { cycleId: next.id }
      await recordEvent(transaction, { ...place, kind: 'cycle-started', detail })
    }

    const moved = await transaction
      .update(issue)
      .set({ cycleId: next?.id ?? null, updatedAt: new Date() })
      .where(and(inCycle, ne(issue.status, 'done')))
      .returning({ id: issue.id })
    for (const { id } of moved) {
      const detail = { fields: ['cycle'] }
      await recordEvent(transaction, { ...place, issueId: id, kind: 'issue-edited', detail })
    }
    return { next }
  })
}
