// Sub-issues share their parent's deletion time, so restoring the parent brings back exactly those.
import {
  and,
  cycle,
  type Database,
  eq,
  gt,
  isNull,
  issue,
  ne,
  or,
  sql,
  type Transaction,
} from '@tracker/database'
import { notFound, requireIssue, requireTeam } from '../account/access.ts'
import { freeWaitingOn } from '../issue/wait/free-issues.ts'
import { recordEvent } from '../live/record-event.ts'
import { findPurgeTime } from './purge-deleted.ts'

export function deleteIssue(database: Database | Transaction, actorId: string, issueId: string) {
  return database.transaction(async (transaction) => {
    const { team } = await requireIssue(transaction, issueId, actorId)
    const deleted = await transaction
      .update(issue)
      .set({ deletedAt: new Date(), deleterId: actorId })
      .where(and(or(eq(issue.id, issueId), eq(issue.parentId, issueId)), isNull(issue.deletedAt)))
      .returning({ id: issue.id, title: issue.title, status: issue.status })
    const place = { organizationId: team.organizationId, teamId: team.id, actorId }
    for (const { id, title, status } of deleted) {
      await recordEvent(transaction, { ...place, issueId: id, kind: 'issue-deleted' })
      if (status !== 'done')
        await freeWaitingOn(transaction, actorId, { id, title, teamId: team.id }, 'deleted')
    }
  })
}

export function restoreIssue(database: Database, actorId: string, issueId: string) {
  return database.transaction(async (transaction) => {
    const [found] = await transaction
      .select()
      .from(issue)
      .where(and(eq(issue.id, issueId), gt(issue.deletedAt, findPurgeTime())))
      .for('update')
    if (!found?.deletedAt) throw notFound()
    const team = await requireTeam(transaction, found.teamId, actorId)

    const restored = await transaction
      .update(issue)
      .set({ deletedAt: null, deleterId: null })
      .where(
        or(
          eq(issue.id, issueId),
          and(eq(issue.parentId, issueId), eq(issue.deletedAt, found.deletedAt)),
        ),
      )
      .returning({ id: issue.id })
    const place = { organizationId: team.organizationId, teamId: team.id, actorId }
    for (const { id } of restored) {
      await leaveMissingPlaces(transaction, id)
      await recordEvent(transaction, { ...place, issueId: id, kind: 'issue-restored' })
    }
  })
}

async function leaveMissingPlaces(transaction: Transaction, issueId: string) {
  const isParentGone = sql`${issue.parentId} in (select id from ${issue} as parent where parent.deleted_at is not null or parent.parent_id is not null)`
  const isCycleFinished = sql`${issue.cycleId} in (select id from ${cycle} where finished_at is not null)`
  const isRestored = eq(issue.id, issueId)
  await transaction.update(issue).set({ parentId: null }).where(and(isRestored, isParentGone))
  await transaction
    .update(issue)
    .set({ cycleId: null })
    .where(and(isRestored, ne(issue.status, 'done'), isCycleFinished))
}
