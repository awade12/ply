// The schedule moves to the new copy, so what people change in it carries on to the one after.
// Days that were missed, because the server was off or the issue was deleted, are left out: only the latest one is made.
import { findNextRepeat, findToday, moveDays } from '@tracker/contract'
import {
  and,
  asc,
  type Database,
  eq,
  isNull,
  issue,
  issueRepeat,
  sql,
  team,
} from '@tracker/database'
import { copyIssue } from '../../template/copy-issue.ts'
import { keepLinks, loadLinks } from '../../template/keep-links.ts'
import { createIssue } from '../change/create-issue.ts'
import { selectIssues } from '../read/select-issues.ts'
import { findAppearance } from './save-repeat.ts'

const isDue = and(sql`${issueRepeat.appearsAt} <= now()`, isNull(issue.deletedAt))

export function makeNextIssue(database: Database, issueId: string) {
  return database.transaction(async (transaction) => {
    const [due] = await transaction
      .select({ repeat: issueRepeat, organizationId: team.organizationId })
      .from(issueRepeat)
      .innerJoin(issue, eq(issue.id, issueRepeat.issueId))
      .innerJoin(team, eq(team.id, issue.teamId))
      .where(and(eq(issueRepeat.issueId, issueId), isDue))
      .for('update', { of: issueRepeat, skipLocked: true })
    const [source] = await selectIssues(transaction, null, eq(issue.id, issueId))
    if (!due || !source) return
    const { repeat, organizationId } = due
    const { every, startsOn, daysEarly, ownerId } = repeat

    const latest = moveDays(findToday(repeat.timeZone), daysEarly)
    let dueOn = repeat.nextOn
    let nextOn = findNextRepeat(every, startsOn, dueOn)
    while (nextOn <= latest) {
      dueOn = nextOn
      nextOn = findNextRepeat(every, startsOn, dueOn)
    }

    const parts = await selectIssues(transaction, null, eq(issue.parentId, issueId)).orderBy(
      asc(issue.number),
    )
    const links = await loadLinks(transaction, { id: ownerId, organizationId })
    const copy = { ...copyIssue(source, parts), holderId: repeat.holderId }
    const made = await createIssue(
      transaction,
      ownerId,
      source.teamId,
      {
        ...keepLinks(links, source.teamId, copy),
        status: 'todo',
        cycleId: null,
        parentId: null,
        waitsOnIds: [],
        dueOn,
      },
      { isRepeat: true },
    )
    await transaction
      .update(issueRepeat)
      .set({ issueId: made.id, nextOn, appearsAt: findAppearance({ ...repeat, nextOn }) })
      .where(eq(issueRepeat.issueId, issueId))
  })
}

export async function makeDueIssues(database: Database) {
  const due = await database
    .select({ issueId: issueRepeat.issueId })
    .from(issueRepeat)
    .innerJoin(issue, eq(issue.id, issueRepeat.issueId))
    .where(isDue)
    .orderBy(asc(issueRepeat.appearsAt))
  for (const { issueId } of due) await makeNextIssue(database, issueId).catch(console.error)
}
