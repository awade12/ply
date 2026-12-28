import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireMember } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { deleteIssue, restoreIssue } from './delete-issue.ts'
import { deleteProject, restoreProject } from './delete-project.ts'
import { listDeleted } from './list-deleted.ts'

const issuePath = zValidator('param', z.object({ issueId: z.uuid() }))
const projectPath = zValidator('param', z.object({ projectId: z.uuid() }))

export function createDeletedWorkRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/workspaces/:organizationId/deleted', async (context) => {
      const organizationId = context.req.param('organizationId')
      const { id } = context.var.user
      await requireMember(database, organizationId, id)
      return context.json(await listDeleted(database, { id, organizationId }))
    })
    .delete('/issues/:issueId', issuePath, async (context) => {
      await deleteIssue(database, context.var.user.id, context.req.valid('param').issueId)
      return context.json({ deleted: true })
    })
    .post('/issues/:issueId/restore', issuePath, async (context) => {
      await restoreIssue(database, context.var.user.id, context.req.valid('param').issueId)
      return context.json({ restored: true })
    })
    .delete('/projects/:projectId', projectPath, async (context) => {
      await deleteProject(database, context.var.user.id, context.req.valid('param').projectId)
      return context.json({ deleted: true })
    })
    .post('/projects/:projectId/restore', projectPath, async (context) => {
      await restoreProject(database, context.var.user.id, context.req.valid('param').projectId)
      return context.json({ restored: true })
    })
}
