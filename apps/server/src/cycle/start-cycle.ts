import type { StartCycleInput } from '@tracker/contract'
import { and, cycle, type Database, eq, sql, type Transaction, team } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireTeam } from '../account/access.ts'
import { recordEvent } from '../live/record-event.ts'

const dayMilliseconds = 86_400_000
const daysPerWeek = 7

export function addDays(day: string, count: number) {
  const date = new Date(Date.parse(day) + count * dayMilliseconds)
  return date.toISOString().slice(0, 10)
}

export function startCycle(
  database: Database,
  actorId: string,
  teamId: string,
  { startsOn, weeks }: StartCycleInput,
) {
  return database.transaction(async (transaction) => {
    const { organizationId } = await requireTeam(transaction, teamId, actorId)
    const endsOn = addDays(startsOn, weeks * daysPerWeek - 1)
    const created = await openCycle(transaction, { teamId, startsOn, endsOn })
    const detail = { cycleId: created.id }
    await recordEvent(transaction, {
      organizationId,
      teamId,
      actorId,
      kind: 'cycle-started',
      detail,
    })
    return created
  })
}

type Dates = { teamId: string; startsOn: string; endsOn: string }

export async function openCycle(transaction: Transaction, dates: Dates) {
  const [counted] = await transaction
    .update(team)
    .set({ cycleCount: sql`${team.cycleCount} + 1` })
    .where(and(eq(team.id, dates.teamId), team.hasCycles))
    .returning({ number: team.cycleCount })
  if (!counted) throw new HTTPException(409, { message: 'Cycles are turned off for this team' })

  const [created] = await transaction
    .insert(cycle)
    .values({ ...dates, number: counted.number })
    .onConflictDoNothing()
    .returning()
  if (!created) throw new HTTPException(409, { message: 'This team already has a cycle running' })
  return created
}
