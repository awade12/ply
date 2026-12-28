import type { UpdateIssueInput } from '@tracker/contract'
import { type Database, eq, issue, type Transaction } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireIssue } from '../../account/access.ts'
import { announceChange, recordEvent } from '../../live/record-event.ts'
import { queueLaterEdit } from '../../webhook/queue-deliveries.ts'
import { saveRepeat } from '../repeat/save-repeat.ts'
import { freeIssues, freeWaitingOn } from '../wait/free-issues.ts'
import { replaceWaits } from '../wait/replace-waits.ts'
import { findOngoingEdit } from './find-ongoing-edit.ts'
import { replaceLabels } from './links/replace-labels.ts'
import { requireLinks } from './links/require-links.ts'
import { requireNoSubIssues } from './links/require-no-sub-issues.ts'

const fieldNames = {
  title: 'title',
  description: 'description',
  priority: 'priority',
  projectId: 'project',
  cycleId: 'cycle',
  parentId: 'parent issue',
  dueOn: 'due date',
  isOnRoadmap: 'roadmap',
  roadmapTitle: 'roadmap',
  roadmapText: 'roadmap',
} as const

const editableFields = Object.keys(fieldNames) as (keyof typeof fieldNames)[]

export function updateIssue(
  database: Database | Transaction,
  actorId: string,
  issueId: string,
  { labelIds, waitsOnIds, repeat, ...input }: UpdateIssueInput,
) {
  return database.transaction(async (transaction) => {
    const { issue: before, team } = await requireIssue(transaction, issueId, actorId)
    const parentId = input.parentId === before.parentId ? null : input.parentId
    if (parentId === issueId) {
      throw new HTTPException(422, { message: 'An issue can’t go under itself' })
    }
    if (parentId) await requireNoSubIssues(transaction, issueId)
    await requireLinks(transaction, actorId, team, {
      parentId,
      projectId: input.projectId === before.projectId ? null : input.projectId,
      cycleId: input.cycleId === before.cycleId ? null : input.cycleId,
      labelIds,
    })
    const finishedAt = before.status === 'done' ? before.finishedAt : new Date()
    const status = input.status ?? before.status
    const [after] = await transaction
      .update(issue)
      .set({ ...input, finishedAt: status === 'done' ? finishedAt : null, updatedAt: new Date() })
      .where(eq(issue.id, issueId))
      .returning()
    if (!after) throw new Error('The issue disappeared')

    const place = { organizationId: team.organizationId, teamId: team.id, issueId, actorId }
    if (after.status !== before.status) {
      const detail = { from: before.status, to: after.status }
      await recordEvent(transaction, { ...place, kind: 'status-changed', detail })
      if (after.status === 'done') await freeWaitingOn(transaction, actorId, after, 'finished')
    }
    const hasNewLabels = labelIds && (await replaceLabels(transaction, issueId, labelIds))
    const changed = editableFields.filter((field) => after[field] !== before[field])
    const fields: string[] = [...new Set(changed.map((field) => fieldNames[field]))]
    if (hasNewLabels) fields.push('labels')
    if (repeat !== undefined && (await saveRepeat(transaction, actorId, team, after, repeat))) {
      fields.push('repeat')
    }
    const waiter = { id: issueId, organizationId: team.organizationId }
    const waits = waitsOnIds && (await replaceWaits(transaction, actorId, waiter, waitsOnIds))
    if (waits?.isFreed) await freeIssues(transaction, actorId, [issueId], { how: 'cleared' })
    else if (waits?.hasChanged) fields.push('issues it waits on')
    const ongoingId =
      fields.join() === 'description' ? await findOngoingEdit(transaction, issueId, actorId) : null
    if (ongoingId) await queueLaterEdit(transaction, ongoingId, team.organizationId)
    else if (fields.length > 0) {
      await recordEvent(transaction, { ...place, kind: 'issue-edited', detail: { fields } })
    }
    if (ongoingId || after.position !== before.position) {
      await announceChange(transaction, { ...place, kind: 'issue-edited' })
    }
    return after
  })
}
