// Saves happen every second or so. One person's saves within a few minutes share an entry in the history.
import {
  asc,
  desc,
  type document,
  documentVersion,
  eq,
  inArray,
  type Transaction,
} from '@tracker/database'

const sessionMilliseconds = 5 * 60_000
const maxVersions = 100

type Text = Pick<typeof document.$inferSelect, 'title' | 'content' | 'editorId'>
type DocumentBefore = Text & Pick<typeof document.$inferSelect, 'id' | 'createdAt' | 'updatedAt'>
export type KeepOptions = { isSeparate?: boolean }

export async function keepVersion(
  transaction: Transaction,
  before: DocumentBefore,
  { title, content, editorId }: Text,
  { isSeparate = false }: KeepOptions = {},
) {
  const now = new Date()
  const latest =
    (await findLatest(transaction, before.id)) ?? (await keepFirst(transaction, before))
  const isSameSession =
    !isSeparate &&
    latest?.editorId === editorId &&
    now.getTime() - latest.startedAt.getTime() < sessionMilliseconds

  if (latest && isSameSession) {
    await transaction
      .update(documentVersion)
      .set({ title, content, savedAt: now })
      .where(eq(documentVersion.id, latest.id))
    return
  }
  await transaction
    .insert(documentVersion)
    .values({ documentId: before.id, title, content, editorId, startedAt: now, savedAt: now })
  await dropOldest(transaction, before.id)
}

const versionFields = {
  id: documentVersion.id,
  editorId: documentVersion.editorId,
  startedAt: documentVersion.startedAt,
}

async function findLatest(transaction: Transaction, documentId: string) {
  const [latest] = await transaction
    .select(versionFields)
    .from(documentVersion)
    .where(eq(documentVersion.documentId, documentId))
    .orderBy(desc(documentVersion.savedAt))
    .limit(1)
  return latest
}

async function keepFirst(transaction: Transaction, before: DocumentBefore) {
  const { id: documentId, title, content, editorId, createdAt, updatedAt } = before
  const [first] = await transaction
    .insert(documentVersion)
    .values({ documentId, title, content, editorId, startedAt: createdAt, savedAt: updatedAt })
    .returning(versionFields)
  return first
}

async function dropOldest(transaction: Transaction, documentId: string) {
  const versions = await transaction
    .select({ id: documentVersion.id })
    .from(documentVersion)
    .where(eq(documentVersion.documentId, documentId))
    .orderBy(asc(documentVersion.savedAt))
  const extra = versions.slice(0, Math.max(0, versions.length - maxVersions)).map(({ id }) => id)
  if (extra.length > 0) {
    await transaction.delete(documentVersion).where(inArray(documentVersion.id, extra))
  }
}
