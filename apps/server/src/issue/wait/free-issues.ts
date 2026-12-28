// Call this after something stopped holding issues up. The row locks mean that when two issues finish
// at the same moment, the second one sees the first, so whoever waited on both still hears about it.
import {
  and,
  asc,
  eq,
  inArray,
  isNull,
  issue,
  issueWait,
  ne,
  not,
  sql,
  type Transaction,
  team,
} from '@tracker/database'
import { recordEvent } from '../../live/record-event.ts'
import { isWaiting } from './waits-on.ts'

type Reason = { how: 'finished' | 'deleted'; title: string; teamId: string } | { how: 'cleared' }

export async function freeIssues(
  transaction: Transaction,
  actorId: string,
  issueIds: string[],
  reason: Reason,
) {
  if (issueIds.length === 0) return
  await transaction
    .select({ id: issue.id })
    .from(issue)
    .where(inArray(issue.id, issueIds))
    .orderBy(asc(issue.id))
    .for('update')
  const freed = await transaction
    .select({ id: issue.id, teamId: team.id, organizationId: team.organizationId })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(
      and(
        inArray(issue.id, issueIds),
        ne(issue.status, 'done'),
        isNull(issue.deletedAt),
        not(isWaiting),
      ),
    )
  for (const { id, teamId, organizationId } of freed) {
    await transaction
      .update(issue)
      .set({ heldSince: sql`case when ${issue.holderId} is null then null else now() end` })
      .where(eq(issue.id, id))
    const place = { organizationId, teamId, issueId: id, actorId }
    await recordEvent(transaction, { ...place, kind: 'issue-freed', detail: reason })
  }
}

export async function freeWaitingOn(
  transaction: Transaction,
  actorId: string,
  { id, title, teamId }: { id: string; title: string; teamId: string },
  how: 'finished' | 'deleted',
) {
  const waiting = await transaction
    .select({ id: issueWait.issueId })
    .from(issueWait)
    .where(eq(issueWait.waitsOnId, id))
  const issueIds = waiting.map((found) => found.id)
  await freeIssues(transaction, actorId, issueIds, { how, title, teamId })
}
