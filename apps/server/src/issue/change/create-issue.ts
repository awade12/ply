// A phone with a bad connection names the issue itself and may send it twice. The second time it gets the one it already made.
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
import { HTTPException } from 'hono/http-exception'
import type { z } from 'zod'
import { requireTeam } from '../../account/access.ts'
import { recordEvent } from '../../live/record-event.ts'
import { addWaits } from '../wait/replace-waits.ts'
import { requireLinks } from './links/require-links.ts'

type CreatedIssue = typeof issue.$inferSelect
type CreateOptions = { isRepeat?: boolean; id?: string }

async function findSent(transaction: Transaction, actorId: string, teamId: string, id: string) {
  await transaction.select({ id: team.id }).from(team).where(eq(team.id, teamId)).for('update')
  const [sent] = await transaction.select().from(issue).where(eq(issue.id, id))
  if (!sent) return undefined
  if (sent.creatorId === actorId && sent.teamId === teamId) return sent
  throw new HTTPException(409, { message: 'Something else already uses this id' })
}

export function createIssue(
  database: Database | Transaction,
  actorId: string,
  teamId: string,
  { labelIds, waitsOnIds, subIssues = [], ...input }: z.output<typeof createIssueInput>,
  { isRepeat, id }: CreateOptions = {},
): Promise<CreatedIssue> {
  return database.transaction(async (transaction) => {
    const home = await requireTeam(transaction, teamId, actorId)
    const { organizationId } = home
    const sent = id && (await findSent(transaction, actorId, teamId, id))
    if (sent) return sent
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
        id,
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
