import { and, type Database, document, eq } from '@tracker/database'
import { notFound } from '../../account/access.ts'
import { restoreDocument } from '../../document/deleted/restore-document.ts'
import type { Actor } from '../actor.ts'

export async function restoreDoc(database: Database, actor: Actor, docId: string) {
  const [found] = await database
    .select({ id: document.id })
    .from(document)
    .where(and(eq(document.id, docId), eq(document.organizationId, actor.organizationId)))
  if (!found) throw notFound()
  await restoreDocument(database, actor.id, docId)
}
