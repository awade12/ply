import { zValidator } from '@hono/zod-validator'
import { createKeyInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { addKey, listKeys, removeKey } from './change-keys.ts'

export function createKeyRoutes(services: Services) {
  const { database } = services
  const signedIn = requireUser(services)
  return new Hono()
    .get('/workspaces/:organizationId/keys', signedIn, async (context) => {
      const organizationId = context.req.param('organizationId')
      return context.json(await listKeys(database, context.var.user.id, organizationId))
    })
    .post(
      '/workspaces/:organizationId/keys',
      signedIn,
      zValidator('json', createKeyInput),
      async (context) => {
        const organizationId = context.req.param('organizationId')
        const input = context.req.valid('json')
        return context.json(await addKey(database, context.var.user.id, organizationId, input), 201)
      },
    )
    .delete(
      '/keys/:keyId',
      signedIn,
      zValidator('param', z.object({ keyId: z.uuid() })),
      async (context) => {
        await removeKey(database, context.var.user.id, context.req.valid('param').keyId)
        return context.json({ removed: true })
      },
    )
}
