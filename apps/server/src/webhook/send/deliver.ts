// Claiming a message also plans its next attempt. If the server stops halfway, that attempt still happens.
import {
  and,
  type Database,
  eq,
  event,
  gt,
  inArray,
  isNotNull,
  isNull,
  lt,
  sql,
  webhook,
  webhookDelivery,
} from '@tracker/database'
import type { Services } from '../../services.ts'
import { buildMessage } from '../message/build-message.ts'
import type { Message, MessageType } from '../message/message-shapes.ts'
import { postSafely, SendProblem } from './post-safely.ts'
import { signMessage } from './sign-message.ts'

export type SendServices = Pick<Services, 'database' | 'environment'>

const maxAtOnce = 20
const waitSeconds = [30, 60, 300, 1800, 7200, 21_600, 43_200]
const keepDays = 7
const dayMilliseconds = 86_400_000
const goneStatus = 410

type Target = Pick<typeof webhook.$inferSelect, 'id' | 'url'>

export async function sendMessage(
  { environment }: Pick<SendServices, 'environment'>,
  { id, url }: Target,
  message: Message,
) {
  const { AUTH_SECRET, NODE_ENV, WEBHOOKS_CAN_REACH_PRIVATE } = environment
  const canReachPrivate = NODE_ENV !== 'production' || WEBHOOKS_CAN_REACH_PRIVATE === 'true'
  const body = JSON.stringify(message)
  const headers = signMessage(AUTH_SECRET, id, { id: message.id, body })
  try {
    const status = await postSafely({ url, body, headers }, canReachPrivate)
    const hasArrived = status >= 200 && status < 300
    return {
      problem: hasArrived ? null : `It answered with ${status}`,
      isGone: status === goneStatus,
    }
  } catch (error) {
    if (!(error instanceof SendProblem)) throw error
    return { problem: error.message, isGone: false }
  }
}

async function claimDue(database: Database) {
  const waits = sql.raw(`(array[${waitSeconds.join()}])`)
  const due = database
    .select({ id: webhookDelivery.id })
    .from(webhookDelivery)
    .where(lt(webhookDelivery.nextAttemptAt, sql`now()`))
    .orderBy(webhookDelivery.nextAttemptAt)
    .limit(maxAtOnce)
    .for('update', { skipLocked: true })
  const claimed = await database
    .update(webhookDelivery)
    .set({
      attempts: sql`${webhookDelivery.attempts} + 1`,
      nextAttemptAt: sql`now() + ${waits}[${webhookDelivery.attempts} + 1] * interval '1 second'`,
    })
    .where(inArray(webhookDelivery.id, due))
    .returning({ id: webhookDelivery.id })
  if (claimed.length === 0) return []
  return database
    .select({ delivery: webhookDelivery, webhook, event })
    .from(webhookDelivery)
    .innerJoin(webhook, eq(webhook.id, webhookDelivery.webhookId))
    .innerJoin(event, eq(event.id, webhookDelivery.eventId))
    .where(
      inArray(
        webhookDelivery.id,
        claimed.map(({ id }) => id),
      ),
    )
}

type Claimed = Awaited<ReturnType<typeof claimDue>>[number]

export async function dropWaiting(database: Database, webhookId: string) {
  await database
    .delete(webhookDelivery)
    .where(and(eq(webhookDelivery.webhookId, webhookId), isNotNull(webhookDelivery.nextAttemptAt)))
}

async function stopWebhook(database: Database, webhookId: string) {
  await database
    .update(webhook)
    .set({ isOn: false, stoppedAt: new Date() })
    .where(eq(webhook.id, webhookId))
  await dropWaiting(database, webhookId)
}

async function deliver(
  services: SendServices,
  { delivery, webhook: target, event: saved }: Claimed,
) {
  const { database, environment } = services
  const isThis = eq(webhookDelivery.id, delivery.id)
  const actor = { id: null, organizationId: target.organizationId }
  const place = { database, address: environment.APP_URL, actor }
  const message = await buildMessage(place, delivery.id, delivery.type as MessageType, saved)
  if (!message) return database.delete(webhookDelivery).where(isThis)

  const { problem, isGone } = await sendMessage(services, target, message)
  if (!problem) {
    const arrived = { deliveredAt: new Date(), nextAttemptAt: null, problem: null }
    return database.update(webhookDelivery).set(arrived).where(isThis)
  }
  await database.update(webhookDelivery).set({ problem }).where(isThis)
  if (isGone) return stopWebhook(database, target.id)
  if (delivery.nextAttemptAt) return
  const hasWorkedSince = await database.$count(
    webhookDelivery,
    and(
      eq(webhookDelivery.webhookId, target.id),
      gt(webhookDelivery.deliveredAt, delivery.createdAt),
    ),
  )
  if (!hasWorkedSince) await stopWebhook(database, target.id)
}

export async function deliverDue(services: SendServices) {
  const claimed = await claimDue(services.database)
  const results = await Promise.allSettled(claimed.map((each) => deliver(services, each)))
  for (const result of results) if (result.status === 'rejected') console.error(result.reason)
  return { hasMore: claimed.length === maxAtOnce }
}

export async function purgeDeliveries(database: Database) {
  const limit = new Date(Date.now() - keepDays * dayMilliseconds)
  await database
    .delete(webhookDelivery)
    .where(and(isNull(webhookDelivery.nextAttemptAt), lt(webhookDelivery.createdAt, limit)))
}
