import type { PassIssueInput } from '@tracker/contract'
import { type Database, eq, issue, type Transaction } from '@tracker/database'
import { requireIssue } from '../../account/access.ts'
import { recordEvent } from '../../live/record-event.ts'
import { requireLinks } from './links/require-links.ts'

export function passIssue(
  database: Database | Transaction,
  actorId: string,
  issueId: string,
  { holderId, nextStep = '' }: PassIssueInput,
) {
  return database.transaction(async (transaction) => {
    const { issue: before, team } = await requireIssue(transaction, issueId, actorId)
    await requireLinks(transaction, actorId, team, { holderId })

    const now = new Date()
    const [after] = await transaction
      .update(issue)
      .set({
        holderId,
        passerId: holderId ? actorId : null,
        nextStep: nextStep || null,
        heldSince: holderId ? now : null,
        updatedAt: now,
      })
      .where(eq(issue.id, issueId))
      .returning()

    await recordEvent(transaction, {
      organizationId: team.organizationId,
      teamId: team.id,
      issueId,
      actorId,
      kind: 'issue-passed',
      detail: { from: before.holderId, to: holderId, nextStep },
    })
    return after
  })
}
