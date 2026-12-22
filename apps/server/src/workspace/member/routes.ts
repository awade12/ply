import { zValidator } from '@hono/zod-validator'
import { changeRoleInput } from '@tracker/contract'
import { Hono } from 'hono'
import { requireUser } from '../../account/session.ts'
import type { Services } from '../../services.ts'
import { changeRole } from './change-role.ts'
import { removeMember } from './remove-member.ts'

const path = '/workspaces/:organizationId/members/:userId'

export function createMemberRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(path, requireUser(services))
    .patch(path, zValidator('json', changeRoleInput), async (context) => {
      const { organizationId, userId } = context.req.param()
      const { role } = context.req.valid('json')
      await changeRole(database, context.var.user.id, organizationId, userId, role)
      return context.json({ saved: true })
    })
    .delete(path, async (context) => {
      const { organizationId, userId } = context.req.param()
      return context.json(await removeMember(database, context.var.user.id, organizationId, userId))
    })
}
