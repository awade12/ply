// One week more than the graphs show is counted, so the first one can also be compared with the week before.
import { moveWeeks, type RecapInput, recapWeeks } from '@tracker/contract'
import {
  and,
  asc,
  type Database,
  desc,
  eq,
  isNotNull,
  isNull,
  issue,
  ne,
  not,
  type SQL,
  sql,
  weekSummary,
} from '@tracker/database'
import { isWaiting } from '../issue/wait/waits-on.ts'

const maxListed = 200
const longestWaits = 3

export async function loadRecap(
  database: Database,
  teamId: string,
  { week, until, timeZone }: RecapInput,
) {
  const startOf = (day: string) => sql`(${day}::date::timestamp at time zone ${timeZone})`
  const finishedBetween = (from: string, to: string) =>
    and(
      eq(issue.teamId, teamId),
      eq(issue.status, 'done'),
      isNull(issue.deletedAt),
      sql`${issue.finishedAt} >= ${startOf(from)}`,
      sql`${issue.finishedAt} < ${startOf(to)}`,
    )
  const isOpen = and(eq(issue.teamId, teamId), ne(issue.status, 'done'), isNull(issue.deletedAt))
  const isMove = and(isOpen, isNotNull(issue.holderId), not(isWaiting))
  const firstWeek = moveWeeks(until, -recapWeeks)
  const columns = {
    id: issue.id,
    number: issue.number,
    title: issue.title,
    holderId: issue.holderId,
  }
  const daysToFinish: SQL<number> = sql`percentile_cont(0.5) within group (
    order by extract(epoch from ${issue.finishedAt} - ${issue.createdAt})::float8 / 86400
  )`

  const [counted, done, moves, waits, openWithNobody, earlier, [summary]] = await Promise.all([
    database
      .select({
        week: sql<string>`date_trunc('week', ${issue.finishedAt} at time zone ${timeZone})::date::text`,
        doneCount: sql<number>`count(*)::int`,
        daysToFinish,
      })
      .from(issue)
      .where(finishedBetween(firstWeek, moveWeeks(until, 1)))
      .groupBy(sql`1`),
    database
      .select(columns)
      .from(issue)
      .where(finishedBetween(week, moveWeeks(week, 1)))
      .orderBy(desc(issue.finishedAt), desc(issue.number))
      .limit(maxListed),
    database
      .select({ holderId: issue.holderId, count: sql<number>`count(*)::int` })
      .from(issue)
      .where(isMove)
      .groupBy(issue.holderId)
      .orderBy(desc(sql`count(*)`), asc(issue.holderId)),
    database
      .select({ ...columns, heldSince: issue.heldSince })
      .from(issue)
      .where(and(isMove, sql`${issue.heldSince} < now() - interval '1 day'`))
      .orderBy(asc(issue.heldSince))
      .limit(longestWaits),
    database.$count(issue, and(isOpen, isNull(issue.holderId))),
    database
      .select({ id: issue.id })
      .from(issue)
      .where(finishedBetween('1970-01-05', week))
      .limit(1),
    database
      .select({
        text: weekSummary.text,
        actorId: weekSummary.actorId,
        through: weekSummary.through,
      })
      .from(weekSummary)
      .where(and(eq(weekSummary.teamId, teamId), eq(weekSummary.week, week))),
  ])

  const weeks = Array.from({ length: recapWeeks + 1 }, (_, index) => {
    const day = moveWeeks(firstWeek, index)
    const found = counted.find((each) => each.week === day)
    return {
      week: day,
      doneCount: found?.doneCount ?? 0,
      daysToFinish: found?.daysToFinish ?? null,
    }
  })
  return {
    weeks,
    done,
    moves,
    waits,
    openWithNobody,
    hasEarlier: earlier.length > 0,
    summary: summary ?? null,
  }
}
