// The first day is kept when the new one still follows from it, so the 31st survives a short month.
import { findNextRepeat, findToday, moveDays, type Repeat } from '@tracker/contract'
import { eq, type issue, issueRepeat, sql, type Transaction, type team } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireLinks } from '../change/links/require-links.ts'

type Saved = Pick<typeof issue.$inferSelect, 'id' | 'dueOn'>

export const findAppearance = ({ nextOn, daysEarly, timeZone }: Repeat) =>
  sql`(${moveDays(nextOn, -daysEarly)}::date + time '07:00') at time zone ${timeZone}`

function findFirstDay({ every, nextOn }: Repeat, candidates: (string | null | undefined)[]) {
  const dayBefore = moveDays(nextOn, -1)
  const follows = (first: string) =>
    first < nextOn && findNextRepeat(every, first, dayBefore) === nextOn
  return candidates.find((first) => first && follows(first)) ?? nextOn
}

export async function saveRepeat(
  transaction: Transaction,
  actorId: string,
  home: typeof team.$inferSelect,
  { id: issueId, dueOn }: Saved,
  repeat: Repeat | null,
) {
  const isThis = eq(issueRepeat.issueId, issueId)
  if (!repeat) {
    const removed = await transaction.delete(issueRepeat).where(isThis).returning()
    return removed.length > 0
  }
  const [before] = await transaction.select().from(issueRepeat).where(isThis).for('update')
  const { every, nextOn, daysEarly, holderId, timeZone } = repeat
  const wanted = { every, nextOn, daysEarly, holderId, timeZone }
  const names = ['every', 'nextOn', 'daysEarly', 'holderId', 'timeZone'] as const
  if (before && names.every((name) => before[name] === wanted[name])) return false

  if (nextOn <= findToday(timeZone)) {
    throw new HTTPException(422, { message: 'Choose a day after today for the next one' })
  }
  await requireLinks(transaction, actorId, home, { holderId })
  const values = {
    ...wanted,
    startsOn: findFirstDay(repeat, [before?.startsOn, dueOn]),
    appearsAt: findAppearance(repeat),
  }
  await transaction
    .insert(issueRepeat)
    .values({ issueId, ownerId: actorId, ...values })
    .onConflictDoUpdate({ target: issueRepeat.issueId, set: { ...values, ownerId: actorId } })
  return true
}
