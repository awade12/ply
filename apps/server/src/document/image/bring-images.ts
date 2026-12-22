// A project's pictures are erased with it, so a doc that moves out takes its own along, also those in older versions.
// Pictures that another doc shows too stay where they are.
import {
  and,
  document,
  documentVersion,
  eq,
  exists,
  image,
  ne,
  not,
  type SQL,
  sql,
  type Transaction,
} from '@tracker/database'

const showsImage = (content: typeof document.content | typeof documentVersion.content) =>
  sql`${content}::text like '%' || ${image.id}::text || '%'`

function isShownIn(transaction: Transaction, docs: SQL | undefined) {
  const current = transaction
    .select({ id: document.id })
    .from(document)
    .where(and(docs, showsImage(document.content)))
  const older = transaction
    .select({ id: documentVersion.id })
    .from(documentVersion)
    .innerJoin(document, eq(document.id, documentVersion.documentId))
    .where(and(docs, showsImage(documentVersion.content)))
  return sql`(${exists(current)} or ${exists(older)})`
}

export async function bringImages(transaction: Transaction, documentId: string, projectId: string) {
  const isOther = and(eq(document.projectId, projectId), ne(document.id, documentId))
  await transaction
    .update(image)
    .set({ projectId: null, documentId })
    .where(
      and(
        eq(image.projectId, projectId),
        isShownIn(transaction, eq(document.id, documentId)),
        not(isShownIn(transaction, isOther)),
      ),
    )
}
