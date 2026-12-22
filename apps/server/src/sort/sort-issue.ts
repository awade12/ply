// The row lock means two people sorting the same team never answer the same issue twice.
import type { SortChoice, UpdateIssueInput } from '@tracker/contract'
import { and, cycle, type Database, eq, isNull, issue, type Transaction } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireIssue } from '../account/access.ts'
import { passIssue } from '../issue/change/pass-issue.ts'
import { updateIssue } from '../issue/change/update-issue.ts'
import { recordEvent } from '../live/record-event.ts'
import { isUnsorted } from './list-unsorted.ts'

async function findOpenCycleId(transaction: Transaction, teamId: string) {
  const [open] = await transaction
    .select({ id: cycle.id })
    .from(cycle)
    .where(and(eq(cycle.teamId, teamId), isNull(cycle.finishedAt)))
  return open?.id
}

async function planChange(
  transaction: Transaction,
  { teamId, status }: typeof issue.$inferSelect,
  choice: SortChoice,
): Promise<UpdateIssueInput> {
  if (choice.answer === 'close') return { status: 'done' }
  if (choice.answer === 'backlog') return { status: 'backlog' }
  const isForCycle = choice.answer === 'ready' || choice.isInCycle
  return {
    status: status === 'backlog' ? 'todo' : status,
    cycleId: isForCycle ? await findOpenCycleId(transaction, teamId) : undefined,
  }
}

export function sortIssue(
  database: Database,
  actorId: string,
  issueId: string,
  choice: SortChoice,
) {
  return database.transaction(async (transaction) => {
    const { issue: before, team } = await requireIssue(transaction, issueId, actorId)
    const [unsorted] = await transaction
      .select({ id: issue.id })
      .from(issue)
      .where(and(eq(issue.id, issueId), isUnsorted))
      .for('update')
    if (!unsorted) {
      throw new HTTPException(409, { message: 'Someone else already sorted this issue' })
    }

    const change = await planChange(transaction, before, choice)
    const after = await updateIssue(transaction, actorId, issueId, change)
    if (choice.answer === 'give') {
      await passIssue(transaction, actorId, issueId, { holderId: choice.holderId })
    }
    const hasMoved = after.status !== before.status || after.cycleId !== before.cycleId
    if (choice.answer === 'close' || (choice.answer !== 'give' && !hasMoved)) {
      await recordEvent(transaction, {
        organizationId: team.organizationId,
        teamId: team.id,
        issueId,
        actorId,
        kind: 'issue-sorted',
        detail: { answer: choice.answer },
      })
    }

    const now = new Date()
    await transaction
      .update(issue)
      .set({ sortedAt: now, updatedAt: now })
      .where(eq(issue.id, issueId))
    return { savedAt: now.toISOString() }
  })
}
