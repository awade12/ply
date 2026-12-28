import { zValidator } from '@hono/zod-validator'
import { sortChoice, undoSortInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireMember, requireTeam } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { countUnsorted, listUnsorted } from './list-unsorted.ts'
import { sortIssue } from './sort-issue.ts'
import { undoSort } from './undo-sort.ts'

const teamPath = zValidator('param', z.object({ teamId: z.uuid() }))
const issuePath = zValidator('param', z.object({ issueId: z.uuid() }))

export function createSortRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/teams/:teamId/unsorted', teamPath, async (context) => {
      const { teamId } = context.req.valid('param')
      await requireTeam(database, teamId, context.var.user.id)
      return context.json(await listUnsorted(database, context.var.user.id, teamId))
    })
    .get('/workspaces/:organizationId/unsorted', async (context) => {
      const organizationId = context.req.param('organizationId')
      const { id } = context.var.user
      await requireMember(database, organizationId, id)
      return context.json(await countUnsorted(database, { id, organizationId }))
    })
    .post('/issues/:issueId/sort', issuePath, zValidator('json', sortChoice), async (context) => {
      const { issueId } = context.req.valid('param')
      const choice = context.req.valid('json')
      return context.json(await sortIssue(database, context.var.user.id, issueId, choice))
    })
    .post(
      '/issues/:issueId/unsort',
      issuePath,
      zValidator('json', undoSortInput),
      async (context) => {
        const { issueId } = context.req.valid('param')
        await undoSort(database, context.var.user.id, issueId, context.req.valid('json'))
        return context.json({ saved: true })
      },
    )
}
