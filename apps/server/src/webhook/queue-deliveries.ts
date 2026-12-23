// Runs in the same transaction as the change, so a message is never lost and never sent for a change that failed.
import type { EventKind } from '@tracker/contract'
import {
  and,
  type Database,
  eq,
  isNotNull,
  isNull,
  issue,
  ne,
  not,
  sql,
  type Transaction,
  webhook,
  webhookDelivery,
} from '@tracker/database'
import { isWaiting } from '../issue/wait/waits-on.ts'
import type { MessageType } from './message/message-shapes.ts'

const typesByKind: Partial<Record<EventKind, MessageType[]>> = {
  'issue-created': ['issue.created', 'move.started'],
  'issue-passed': ['issue.updated', 'move.started'],
  'issue-freed': ['issue.updated', 'move.started'],
  'status-changed': ['issue.updated'],
  'issue-edited': ['issue.updated'],
  'issue-deleted': ['issue.deleted'],
  'issue-restored': ['issue.restored'],
  commented: ['comment.created'],
  'file-added': ['issue.updated'],
  'file-removed': ['issue.updated'],
  'file-restored': ['issue.updated'],
  'project-created': ['project.created'],
  'project-edited': ['project.updated'],
  'project-deleted': ['project.deleted'],
  'project-restored': ['project.restored'],
  'cycle-started': ['cycle.started'],
  'cycle-finished': ['cycle.finished'],
}

type SavedEvent = { id: number; kind: EventKind; organizationId: string; issueId?: string }

const wants = ({ topics }: typeof webhook.$inferSelect, type: MessageType) =>
  topics.some((topic) => type.startsWith(topic.slice(0, -1)))

const listListening = (transaction: Transaction, organizationId: string) =>
  transaction
    .select()
    .from(webhook)
    .where(and(eq(webhook.organizationId, organizationId), webhook.isOn))

export async function isSomeonesMove(reader: Database | Transaction, issueId = '') {
  const isMove = and(
    eq(issue.id, issueId),
    isNotNull(issue.holderId),
    ne(issue.status, 'done'),
    isNull(issue.deletedAt),
    not(isWaiting),
  )
  return (await reader.$count(issue, isMove)) > 0
}

export async function queueDeliveries(transaction: Transaction, saved: SavedEvent) {
  const types = typesByKind[saved.kind]
  if (!types) return
  const listening = await listListening(transaction, saved.organizationId)
  const rows = listening.flatMap((found) =>
    types
      .filter((type) => wants(found, type))
      .map((type) => ({ webhookId: found.id, eventId: saved.id, type })),
  )
  const hasMove = rows.some(({ type }) => type === 'move.started')
  const isMove = hasMove && (await isSomeonesMove(transaction, saved.issueId))
  const wanted = rows.filter(({ type }) => type !== 'move.started' || isMove)
  if (wanted.length > 0) await transaction.insert(webhookDelivery).values(wanted)
}

export async function queueLaterEdit(
  transaction: Transaction,
  eventId: number,
  organizationId: string,
) {
  const type = 'issue.updated'
  for (const found of await listListening(transaction, organizationId)) {
    if (!wants(found, type)) continue
    const isQueued = and(
      eq(webhookDelivery.webhookId, found.id),
      eq(webhookDelivery.eventId, eventId),
      eq(webhookDelivery.attempts, 0),
    )
    if (await transaction.$count(webhookDelivery, isQueued)) continue
    const nextAttemptAt = sql`now() + interval '1 minute'`
    await transaction
      .insert(webhookDelivery)
      .values({ webhookId: found.id, eventId, type, nextAttemptAt })
  }
}
