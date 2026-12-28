import { zValidator } from '@hono/zod-validator'
import { changeMemberTeamsInput, changeRoleInput } from '@tracker/contract'
import { Hono } from 'hono'
import { requireUser } from '../../account/session.ts'
import type { Services } from '../../services.ts'
import { changeRole } from './change-role.ts'
import { removeMember } from './remove-member.ts'
import { changeTeams } from './teams/change-teams.ts'

const path = '/workspaces/:organizationId/members/:userId'
const teamsPath = `${path}/teams` as const

export function createMemberRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(path, requireUser(services))
    .use(teamsPath, requireUser(services))
    .patch(path, zValidator('json', changeRoleInput), async (context) => {
      const { organizationId, userId } = context.req.param()
      const { role } = context.req.valid('json')
      await changeRole(database, context.var.user.id, organizationId, userId, role)
      return context.json({ saved: true })
    })
    .put(teamsPath, zValidator('json', changeMemberTeamsInput), async (context) => {
      const person = context.req.param()
      const { teamIds } = context.req.valid('json')
      return context.json(await changeTeams(database, context.var.user.id, person, teamIds))
    })
    .delete(path, async (context) => {
      const { organizationId, userId } = context.req.param()
      return context.json(await removeMember(database, context.var.user.id, organizationId, userId))
    })
}
