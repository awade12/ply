import { and, type Database, document, eq, inArray, issue, project } from '@tracker/database'
import { isDocumentSeen, type Viewer } from '../../account/limit/team-limit.ts'
import { findIssue } from '../../mcp/place/find-issue.ts'
import { type Call, readFields } from './read-messages.ts'

const isId = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)

export async function findDocTitles(database: Database, viewer: Viewer, calls: Call[]) {
  const ids = [...new Set(calls.map((call) => readFields(call).doc).filter(isId))]
  if (ids.length === 0) return new Map<string, string>()
  const found = await database
    .select({ id: document.id, title: document.title })
    .from(document)
    .leftJoin(project, eq(project.id, document.projectId))
    .where(
      and(
        eq(document.organizationId, viewer.organizationId),
        inArray(document.id, ids),
        isDocumentSeen(viewer.id),
      ),
    )
  return new Map(found.map(({ id, title }) => [id, title || 'Untitled']))
}

export async function findIssueTitle(database: Database, viewer: Viewer, name: string) {
  const known = await findIssue(database, viewer, name).catch(() => undefined)
  if (!known) return undefined
  const [found] = await database
    .select({ title: issue.title })
    .from(issue)
    .where(eq(issue.id, known.id))
  return found?.title
}
