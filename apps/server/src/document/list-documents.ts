import { and, type Database, desc, document, getTableColumns, isNull } from '@tracker/database'
import { type DocumentPlace, isInPlace } from './document-place.ts'

export function listDocuments(database: Database, place: DocumentPlace) {
  const { content: _content, ...columns } = getTableColumns(document)
  return database
    .select(columns)
    .from(document)
    .where(and(isInPlace(place), isNull(document.deletedAt)))
    .orderBy(desc(document.updatedAt))
}
