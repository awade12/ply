import { randomUUID } from 'node:crypto'
import { zValidator } from '@hono/zod-validator'
import { createWebhookInput, updateWebhookInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import {
  createWebhook,
  deleteWebhook,
  listWebhooks,
  requireWebhook,
  updateWebhook,
} from './change-webhooks.ts'
import { sendMessage } from './send/deliver.ts'
import { showSecret } from './send/sign-message.ts'

const webhookPath = zValidator('param', z.object({ webhookId: z.uuid() }))

export function createWebhookRoutes(services: Services) {
  const { database, environment } = services
  const signedIn = requireUser(services)
  return new Hono()
    .get('/workspaces/:organizationId/webhooks', signedIn, async (context) => {
      const organizationId = context.req.param('organizationId')
      return context.json(await listWebhooks(database, context.var.user.id, organizationId))
    })
    .post(
      '/workspaces/:organizationId/webhooks',
      signedIn,
      zValidator('json', createWebhookInput),
      async (context) => {
        const organizationId = context.req.param('organizationId')
        const input = context.req.valid('json')
        const userId = context.var.user.id
        return context.json(await createWebhook(database, userId, organizationId, input), 201)
      },
    )
    .get('/webhooks/:webhookId/secret', signedIn, webhookPath, async (context) => {
      const { webhookId } = context.req.valid('param')
      await requireWebhook(database, context.var.user.id, webhookId)
      return context.json({ secret: showSecret(environment.AUTH_SECRET, webhookId) })
    })
    .post('/webhooks/:webhookId/test', signedIn, webhookPath, async (context) => {
      const { user } = context.var
      const target = await requireWebhook(database, user.id, context.req.valid('param').webhookId)
      const { problem } = await sendMessage(services, target, {
        id: randomUUID(),
        type: 'test',
        createdAt: new Date().toISOString(),
        text: `${user.name} sent a test from Ply`,
        actor: { id: user.id, name: user.name },
        through: null,
        data: {},
      })
      return context.json({ problem })
    })
    .patch(
      '/webhooks/:webhookId',
      signedIn,
      webhookPath,
      zValidator('json', updateWebhookInput),
      async (context) => {
        const { webhookId } = context.req.valid('param')
        const input = context.req.valid('json')
        await updateWebhook(database, context.var.user.id, webhookId, input)
        return context.json({ saved: true })
      },
    )
    .delete('/webhooks/:webhookId', signedIn, webhookPath, async (context) => {
      const { webhookId } = context.req.valid('param')
      await deleteWebhook(database, context.var.user.id, webhookId)
      return context.json({ deleted: true })
    })
}
