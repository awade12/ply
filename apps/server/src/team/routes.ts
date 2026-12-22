import { zValidator } from '@hono/zod-validator'
import { createTeamInput, updateTeamInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireMember } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { changeTeam } from './change-team.ts'
import { createTeam } from './create-team.ts'
import { listWorkspaces } from './list-workspaces.ts'

const teamPath = zValidator('param', z.object({ teamId: z.uuid() }))

export function createTeamRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/workspaces', async (context) =>
      context.json(await listWorkspaces(database, context.var.user.id)),
    )
    .post('/teams', zValidator('json', createTeamInput), async (context) => {
      const input = context.req.valid('json')
      await requireMember(database, input.organizationId, context.var.user.id)
      return context.json(await createTeam(database, context.var.user.id, input), 201)
    })
    .patch('/teams/:teamId', teamPath, zValidator('json', updateTeamInput), async (context) => {
      const { teamId } = context.req.valid('param')
      await changeTeam(database, context.var.user.id, teamId, context.req.valid('json'))
      return context.json({ saved: true })
    })
}
