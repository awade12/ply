import { zValidator } from '@hono/zod-validator'
import { finishCycleInput, startCycleInput } from '@tracker/contract'
import { cycle, desc, eq } from '@tracker/database'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireTeam } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { finishCycle } from './finish-cycle.ts'
import { startCycle } from './start-cycle.ts'

const teamPath = zValidator('param', z.object({ teamId: z.uuid() }))
const cyclePath = zValidator('param', z.object({ cycleId: z.uuid() }))

export function createCycleRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/teams/:teamId/cycles', teamPath, async (context) => {
      const { teamId } = context.req.valid('param')
      await requireTeam(database, teamId, context.var.user.id)
      const cycles = await database
        .select()
        .from(cycle)
        .where(eq(cycle.teamId, teamId))
        .orderBy(desc(cycle.number))
      return context.json(cycles)
    })
    .post(
      '/teams/:teamId/cycles',
      teamPath,
      zValidator('json', startCycleInput),
      async (context) => {
        const { teamId } = context.req.valid('param')
        const input = context.req.valid('json')
        return context.json(await startCycle(database, context.var.user.id, teamId, input), 201)
      },
    )
    .post(
      '/cycles/:cycleId/finish',
      cyclePath,
      zValidator('json', finishCycleInput),
      async (context) => {
        const { cycleId } = context.req.valid('param')
        const input = context.req.valid('json')
        return context.json(await finishCycle(database, context.var.user.id, cycleId, input))
      },
    )
}
