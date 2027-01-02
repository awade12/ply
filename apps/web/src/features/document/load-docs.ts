import type { QueryClient } from '@tanstack/react-query'
import { findOpen } from '@tracker/client'
import { z } from 'zod'
import {
  type DocsPlace,
  deletedDocumentsQuery,
  documentQuery,
  documentsQuery,
} from './documents-query.ts'

export const docsSearch = z.object({
  doc: z.string().optional().catch(undefined),
  view: z.enum(['history', 'deleted']).optional().catch(undefined),
})

export async function loadDocs(
  queryClient: QueryClient,
  place: DocsPlace,
  { doc, view }: z.infer<typeof docsSearch>,
) {
  const [documents] = await Promise.all([
    queryClient.ensureQueryData(documentsQuery(place)),
    queryClient.ensureQueryData(deletedDocumentsQuery(place)),
  ])
  const opened = place.projectId
    ? (documents.find(({ id }) => id === doc) ?? documents[0])
    : findOpen(documents, doc)
  if (opened && !view) await queryClient.ensureQueryData(documentQuery(opened.id))
}
