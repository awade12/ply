import { zValidator } from '@hono/zod-validator'
import { allowAppInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireMember } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { answerRequest, describeRequest, packRequest } from './allow-app.ts'
import { disconnectApp, listConnections } from './connections.ts'

export function createConnectionRoutes(services: Services) {
  const { database } = services
  const signedIn = requireUser(services)
  return new Hono()
    .get('/connect', (context) => {
      const { search } = new URL(context.req.url)
      return context.redirect(`/connect?request=${packRequest(search)}`)
    })
    .get(
      '/connect/:request',
      signedIn,
      zValidator('param', z.object({ request: allowAppInput.shape.request })),
      async (context) =>
        context.json(await describeRequest(services, context.req.valid('param').request)),
    )
    .post('/connect', signedIn, zValidator('json', allowAppInput), async (context) => {
      const input = context.req.valid('json')
      const { headers } = context.req.raw
      return context.json(await answerRequest(services, context.var.user.id, headers, input))
    })
    .get('/workspaces/:organizationId/connections', signedIn, async (context) => {
      const organizationId = context.req.param('organizationId')
      await requireMember(database, organizationId, context.var.user.id)
      return context.json(await listConnections(database, context.var.user.id, organizationId))
    })
    .delete('/connections/:connectionId', signedIn, async (context) => {
      await disconnectApp(database, context.var.user.id, context.req.param('connectionId'))
      return context.json({ disconnected: true })
    })
}
