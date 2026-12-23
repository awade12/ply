import { and, type Database, document, eq, inArray, issue } from '@tracker/database'
import { findIssue } from '../../mcp/place/find-issue.ts'
import { type Call, readFields } from './read-messages.ts'

const isId = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)

export async function findDocTitles(database: Database, organizationId: string, calls: Call[]) {
  const ids = [...new Set(calls.map((call) => readFields(call).doc).filter(isId))]
  if (ids.length === 0) return new Map<string, string>()
  const found = await database
    .select({ id: document.id, title: document.title })
    .from(document)
    .where(and(eq(document.organizationId, organizationId), inArray(document.id, ids)))
  return new Map(found.map(({ id, title }) => [id, title || 'Untitled']))
}

export async function findIssueTitle(database: Database, organizationId: string, name: string) {
  const known = await findIssue(database, organizationId, name).catch(() => undefined)
  if (!known) return undefined
  const [found] = await database
    .select({ title: issue.title })
    .from(issue)
    .where(eq(issue.id, known.id))
  return found?.title
}
