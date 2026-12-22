import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireDocument } from '../../account/access.ts'
import { requireUser } from '../../account/session.ts'
import type { Services } from '../../services.ts'
import { compareVersion, listVersions } from './read-versions.ts'
import { restoreVersion } from './restore-version.ts'

const documentPath = zValidator('param', z.object({ documentId: z.uuid() }))
const versionPath = zValidator('param', z.object({ documentId: z.uuid(), versionId: z.uuid() }))

export function createHistoryRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/documents/:documentId/versions', documentPath, async (context) => {
      const { documentId } = context.req.valid('param')
      await requireDocument(database, documentId, context.var.user.id)
      return context.json(await listVersions(database, documentId))
    })
    .get('/documents/:documentId/versions/:versionId', versionPath, async (context) => {
      const { documentId, versionId } = context.req.valid('param')
      await requireDocument(database, documentId, context.var.user.id)
      return context.json(await compareVersion(database, documentId, versionId))
    })
    .post('/documents/:documentId/versions/:versionId/restore', versionPath, async (context) => {
      const { documentId, versionId } = context.req.valid('param')
      await restoreVersion(database, context.var.user.id, documentId, versionId)
      return context.json({ restored: true })
    })
}
