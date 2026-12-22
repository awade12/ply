import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireUser } from '../../account/session.ts'
import type { Services } from '../../services.ts'
import { requirePlace } from '../document-place.ts'
import { listDeletedDocuments, restoreDocument } from './restore-document.ts'

const projectPath = zValidator('param', z.object({ projectId: z.uuid() }))
const documentPath = zValidator('param', z.object({ documentId: z.uuid() }))

export function createDeletedRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/projects/:projectId/deleted-documents', projectPath, async (context) => {
      const place = await requirePlace(database, context.req.valid('param'), context.var.user.id)
      return context.json(await listDeletedDocuments(database, place))
    })
    .get('/workspaces/:organizationId/deleted-documents', async (context) => {
      const chosen = { organizationId: context.req.param('organizationId') }
      const place = await requirePlace(database, chosen, context.var.user.id)
      return context.json(await listDeletedDocuments(database, place))
    })
    .post('/documents/:documentId/restore', documentPath, async (context) => {
      const { documentId } = context.req.valid('param')
      await restoreDocument(database, context.var.user.id, documentId)
      return context.json({ restored: true })
    })
}
