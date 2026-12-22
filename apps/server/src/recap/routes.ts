import { zValidator } from '@hono/zod-validator'
import { recapInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireTeam } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { loadRecap } from './load-recap.ts'

export function createRecapRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get(
      '/teams/:teamId/recap',
      zValidator('param', z.object({ teamId: z.uuid() })),
      zValidator('query', recapInput),
      async (context) => {
        const { teamId } = context.req.valid('param')
        await requireTeam(database, teamId, context.var.user.id)
        return context.json(await loadRecap(database, teamId, context.req.valid('query')))
      },
    )
}
