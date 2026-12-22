import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireProject } from '../../account/access.ts'
import { requireUser } from '../../account/session.ts'
import type { Services } from '../../services.ts'
import { listDeletedDocuments, restoreDocument } from './restore-document.ts'

const projectPath = zValidator('param', z.object({ projectId: z.uuid() }))
const documentPath = zValidator('param', z.object({ documentId: z.uuid() }))

export function createDeletedRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/projects/:projectId/deleted-documents', projectPath, async (context) => {
      const { projectId } = context.req.valid('param')
      await requireProject(database, projectId, context.var.user.id)
      return context.json(await listDeletedDocuments(database, projectId))
    })
    .post('/documents/:documentId/restore', documentPath, async (context) => {
      const { documentId } = context.req.valid('param')
      await restoreDocument(database, context.var.user.id, documentId)
      return context.json({ restored: true })
    })
}
