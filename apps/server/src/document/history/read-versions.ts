import {
  and,
  type Database,
  desc,
  documentVersion,
  eq,
  lt,
  type Transaction,
} from '@tracker/database'
import { notFound } from '../../account/access.ts'

export function listVersions(database: Database, documentId: string) {
  return database
    .select({
      id: documentVersion.id,
      editorId: documentVersion.editorId,
      savedAt: documentVersion.savedAt,
    })
    .from(documentVersion)
    .where(eq(documentVersion.documentId, documentId))
    .orderBy(desc(documentVersion.savedAt))
}

export async function loadVersion(
  reader: Database | Transaction,
  documentId: string,
  versionId: string,
) {
  const [found] = await reader
    .select()
    .from(documentVersion)
    .where(and(eq(documentVersion.id, versionId), eq(documentVersion.documentId, documentId)))
  if (!found) throw notFound()
  return found
}

export async function compareVersion(database: Database, documentId: string, versionId: string) {
  const version = await loadVersion(database, documentId, versionId)
  const [previous] = await database
    .select({ title: documentVersion.title, content: documentVersion.content })
    .from(documentVersion)
    .where(
      and(eq(documentVersion.documentId, documentId), lt(documentVersion.savedAt, version.savedAt)),
    )
    .orderBy(desc(documentVersion.savedAt))
    .limit(1)
  return { version, previous: previous ?? null }
}
