// Postgres only sends the notification if the transaction commits, so browsers never hear about failed changes.
// appName is set while a connected app works for a person, so the history can say who used what.

import { AsyncLocalStorage } from 'node:async_hooks'
import type { EventKind, LiveEvent } from '@tracker/contract'
import { event, sql, type Transaction } from '@tracker/database'
import { queueDeliveries } from '../webhook/queue-deliveries.ts'
import { eventChannel } from './event-feed.ts'

export const appName = new AsyncLocalStorage<string>()

type NewEvent = {
  organizationId: string
  teamId?: string
  projectId?: string
  issueId?: string
  actorId: string
  kind: EventKind
  detail?: Record<string, unknown>
}

export async function recordEvent(transaction: Transaction, { kind, ...values }: NewEvent) {
  const [saved] = await transaction
    .insert(event)
    .values({ kind, ...values, through: appName.getStore() ?? null })
    .returning({ id: event.id })
  if (!saved) throw new Error('The event was not saved')

  await queueDeliveries(transaction, { id: saved.id, kind, ...values })
  await announceChange(transaction, { id: saved.id, kind, ...values })
  return saved.id
}

type ManyEvents = Omit<NewEvent, 'issueId' | 'detail'>

export async function recordManyEvents(
  transaction: Transaction,
  shared: ManyEvents,
  events: Required<Pick<NewEvent, 'issueId' | 'detail'>>[],
) {
  const through = appName.getStore() ?? null
  await transaction.insert(event).values(events.map((each) => ({ ...shared, ...each, through })))
  await announceChange(transaction, shared)
}

type Announcement = Pick<NewEvent, 'organizationId' | 'teamId' | 'projectId' | 'issueId' | 'kind'>

export async function announceChange(
  transaction: Transaction,
  { id, kind, organizationId, teamId, projectId, issueId }: Announcement & { id?: number },
) {
  const message: LiveEvent = {
    id: id ?? null,
    kind,
    organizationId,
    teamId: teamId ?? null,
    projectId: projectId ?? null,
    issueId: issueId ?? null,
  }
  await transaction.execute(sql`select pg_notify(${eventChannel}, ${JSON.stringify(message)})`)
}
