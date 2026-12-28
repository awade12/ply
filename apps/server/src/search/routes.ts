import { zValidator } from '@hono/zod-validator'
import { searchInput } from '@tracker/contract'
import { Hono } from 'hono'
import { requireMember } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { findDocuments } from './find-documents.ts'
import { findIssues } from './find-issues.ts'
import { splitWords } from './match-words.ts'

export function createSearchRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get(
      '/workspaces/:organizationId/search',
      zValidator('query', searchInput),
      async (context) => {
        const organizationId = context.req.param('organizationId')
        const viewer = { id: context.var.user.id, organizationId }
        await requireMember(database, organizationId, viewer.id)
        const { words: typed, place } = context.req.valid('query')
        const words = splitWords(typed)
        if (place === 'notes') {
          return context.json({
            issues: [],
            documents: await findDocuments(database, viewer, words, place),
          })
        }
        const [issues, documents] = await Promise.all([
          findIssues(database, viewer, words),
          findDocuments(database, viewer, words),
        ])
        return context.json({ issues, documents })
      },
    )
}
