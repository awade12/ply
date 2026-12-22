import { zValidator } from '@hono/zod-validator'
import { createViewInput, updateViewInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { createView, deleteView, updateView } from './change-view.ts'

const teamPath = zValidator('param', z.object({ teamId: z.uuid() }))
const viewPath = zValidator('param', z.object({ viewId: z.uuid() }))

export function createViewRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .post(
      '/teams/:teamId/views',
      teamPath,
      zValidator('json', createViewInput),
      async (context) => {
        const { teamId } = context.req.valid('param')
        const input = context.req.valid('json')
        return context.json(await createView(database, context.var.user.id, teamId, input), 201)
      },
    )
    .patch('/views/:viewId', viewPath, zValidator('json', updateViewInput), async (context) => {
      const { viewId } = context.req.valid('param')
      await updateView(database, context.var.user.id, viewId, context.req.valid('json'))
      return context.json({ saved: true })
    })
    .delete('/views/:viewId', viewPath, async (context) => {
      await deleteView(database, context.var.user.id, context.req.valid('param').viewId)
      return context.json({ deleted: true })
    })
}
