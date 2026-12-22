import { and, type Database, desc, document, eq, getTableColumns, isNull } from '@tracker/database'

export function listDocuments(database: Database, projectId: string) {
  const { content: _content, ...columns } = getTableColumns(document)
  return database
    .select(columns)
    .from(document)
    .where(and(eq(document.projectId, projectId), isNull(document.deletedAt)))
    .orderBy(desc(document.updatedAt))
}
