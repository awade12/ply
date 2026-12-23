import { zValidator } from '@hono/zod-validator'
import { arrangeDocumentInput, createDocumentInput, saveDocumentInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireDocument } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { createTurnRoutes } from './board/routes.ts'
import { arrangeDocument, createDocument, deleteDocument } from './change-document.ts'
import { createDeletedRoutes } from './deleted/routes.ts'
import { requirePlace } from './document-place.ts'
import { createHistoryRoutes } from './history/routes.ts'
import { createImageRoutes } from './image/routes.ts'
import { listDocuments } from './list-documents.ts'
import { saveDocument } from './save-document.ts'

const projectPath = zValidator('param', z.object({ projectId: z.uuid() }))
const documentPath = zValidator('param', z.object({ documentId: z.uuid() }))

export function createDocumentRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/projects/:projectId/documents', projectPath, async (context) => {
      const place = await requirePlace(database, context.req.valid('param'), context.var.user.id)
      return context.json(await listDocuments(database, place))
    })
    .get('/workspaces/:organizationId/documents', async (context) => {
      const chosen = { organizationId: context.req.param('organizationId') }
      const place = await requirePlace(database, chosen, context.var.user.id)
      return context.json(await listDocuments(database, place))
    })
    .post(
      '/workspaces/:organizationId/documents',
      zValidator('json', createDocumentInput),
      async (context) => {
        const chosen = { organizationId: context.req.param('organizationId') }
        const input = context.req.valid('json')
        const created = await createDocument(database, context.var.user.id, chosen, input)
        return context.json(created, 201)
      },
    )
    .post(
      '/projects/:projectId/documents',
      projectPath,
      zValidator('json', createDocumentInput),
      async (context) => {
        const chosen = context.req.valid('param')
        const input = context.req.valid('json')
        const created = await createDocument(database, context.var.user.id, chosen, input)
        return context.json(created, 201)
      },
    )
    .get('/documents/:documentId', documentPath, async (context) => {
      const { documentId } = context.req.valid('param')
      const { document } = await requireDocument(database, documentId, context.var.user.id)
      return context.json(document)
    })
    .put(
      '/documents/:documentId',
      documentPath,
      zValidator('json', saveDocumentInput),
      async (context) => {
        const { documentId } = context.req.valid('param')
        const input = context.req.valid('json')
        return context.json(await saveDocument(database, context.var.user.id, documentId, input))
      },
    )
    .patch(
      '/documents/:documentId',
      documentPath,
      zValidator('json', arrangeDocumentInput),
      async (context) => {
        const { documentId } = context.req.valid('param')
        await arrangeDocument(database, context.var.user.id, documentId, context.req.valid('json'))
        return context.json({ saved: true })
      },
    )
    .delete('/documents/:documentId', documentPath, async (context) => {
      const { documentId } = context.req.valid('param')
      await deleteDocument(database, context.var.user.id, documentId)
      return context.json({ deleted: true })
    })
    .route('/', createTurnRoutes(services))
    .route('/', createHistoryRoutes(services))
    .route('/', createDeletedRoutes(services))
    .route('/', createImageRoutes(services))
}
