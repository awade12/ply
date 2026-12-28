import type { createIssueInput } from '@tracker/contract'
import {
  type Database,
  eq,
  issue,
  issueLabel,
  sql,
  type Transaction,
  team,
} from '@tracker/database'
import type { z } from 'zod'
import { requireTeam } from '../../account/access.ts'
import { recordEvent } from '../../live/record-event.ts'
import { addWaits } from '../wait/replace-waits.ts'
import { requireLinks } from './links/require-links.ts'

type CreatedIssue = typeof issue.$inferSelect

export function createIssue(
  database: Database | Transaction,
  actorId: string,
  teamId: string,
  { labelIds, waitsOnIds, subIssues = [], ...input }: z.output<typeof createIssueInput>,
  { isRepeat }: { isRepeat?: boolean } = {},
): Promise<CreatedIssue> {
  return database.transaction(async (transaction) => {
    const home = await requireTeam(transaction, teamId, actorId)
    const { organizationId } = home
    await requireLinks(transaction, actorId, home, { ...input, labelIds })

    const [counted] = await transaction
      .update(team)
      .set({ issueCount: sql`${team.issueCount} + 1` })
      .where(eq(team.id, teamId))
      .returning({ number: team.issueCount })
    if (!counted) throw new Error('The team disappeared')

    const [created] = await transaction
      .insert(issue)
      .values({
        ...input,
        teamId,
        number: counted.number,
        position: -counted.number,
        creatorId: actorId,
        passerId: input.holderId ? actorId : null,
        heldSince: input.holderId ? new Date() : null,
        finishedAt: input.status === 'done' ? new Date() : null,
      })
      .returning()
    if (!created) throw new Error('The issue was not saved')

    if (labelIds.length > 0) {
      const chosen = [...new Set(labelIds)].map((labelId) => ({ issueId: created.id, labelId }))
      await transaction.insert(issueLabel).values(chosen)
    }

    await addWaits(transaction, actorId, { id: created.id, organizationId }, [
      ...new Set(waitsOnIds),
    ])

    await recordEvent(transaction, {
      organizationId,
      teamId,
      issueId: created.id,
      actorId,
      kind: 'issue-created',
      detail: { holderId: input.holderId, isRepeat },
    })

    for (const part of subIssues) {
      const { projectId, cycleId } = created
      const status = created.status === 'backlog' ? ('backlog' as const) : ('todo' as const)
      const shared = { projectId, cycleId, status, parentId: created.id, dueOn: null }
      const fields = { ...shared, ...part, waitsOnIds: [] }
      await createIssue(transaction, actorId, teamId, fields, { isRepeat })
    }
    return created
  })
}
