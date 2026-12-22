// A webhook hears about the whole workspace, so only owners and admins can see or change one.
import type { CreateWebhookInput, UpdateWebhookInput } from '@tracker/contract'
import { asc, type Database, desc, eq, webhook, webhookDelivery } from '@tracker/database'
import { notFound, requireAdmin } from '../account/access.ts'
import { dropWaiting } from './send/deliver.ts'

const maxShown = 8

export async function requireWebhook(database: Database, userId: string, webhookId: string) {
  const [found] = await database.select().from(webhook).where(eq(webhook.id, webhookId))
  if (!found) throw notFound()
  await requireAdmin(database, found.organizationId, userId)
  return found
}

export const listDeliveries = (database: Database, webhookId: string) =>
  database
    .select({
      id: webhookDelivery.id,
      type: webhookDelivery.type,
      attempts: webhookDelivery.attempts,
      nextAttemptAt: webhookDelivery.nextAttemptAt,
      deliveredAt: webhookDelivery.deliveredAt,
      problem: webhookDelivery.problem,
      createdAt: webhookDelivery.createdAt,
    })
    .from(webhookDelivery)
    .where(eq(webhookDelivery.webhookId, webhookId))
    .orderBy(desc(webhookDelivery.createdAt))
    .limit(maxShown)

export async function listWebhooks(database: Database, userId: string, organizationId: string) {
  await requireAdmin(database, organizationId, userId)
  const found = await database
    .select()
    .from(webhook)
    .where(eq(webhook.organizationId, organizationId))
    .orderBy(asc(webhook.createdAt))
  return Promise.all(
    found.map(async ({ id, url, topics, isOn, stoppedAt }) => {
      const deliveries = await listDeliveries(database, id)
      return { id, url, topics, isOn, stoppedAt, deliveries }
    }),
  )
}

export async function createWebhook(
  database: Database,
  creatorId: string,
  organizationId: string,
  input: CreateWebhookInput,
) {
  await requireAdmin(database, organizationId, creatorId)
  const [created] = await database
    .insert(webhook)
    .values({ ...input, organizationId, creatorId })
    .returning({ id: webhook.id })
  if (!created) throw new Error('The webhook was not saved')
  return created
}

export async function updateWebhook(
  database: Database,
  userId: string,
  webhookId: string,
  input: UpdateWebhookInput,
) {
  await requireWebhook(database, userId, webhookId)
  if (Object.keys(input).length === 0) return
  const change = input.isOn === undefined ? input : { ...input, stoppedAt: null }
  await database.update(webhook).set(change).where(eq(webhook.id, webhookId))
  if (input.isOn === false) await dropWaiting(database, webhookId)
}

export async function deleteWebhook(database: Database, userId: string, webhookId: string) {
  await requireWebhook(database, userId, webhookId)
  await database.delete(webhook).where(eq(webhook.id, webhookId))
}
