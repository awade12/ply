import { queryOptions } from '@tanstack/react-query'
import type {
  ArrangeDocumentInput,
  CreateDocumentInput,
  SaveDocumentInput,
} from '@tracker/contract'
import { api, readJson } from '../../shared/api/client.ts'

const listRoute = api.projects[':projectId'].documents
const route = api.documents[':documentId']

const loadDocuments = (projectId: string) => readJson(listRoute.$get({ param: { projectId } }))
const loadDocument = (documentId: string) => readJson(route.$get({ param: { documentId } }))

export type DocumentSummary = Awaited<ReturnType<typeof loadDocuments>>[number]
export type ProjectDocument = Awaited<ReturnType<typeof loadDocument>>

export const documentsQuery = (projectId: string) =>
  queryOptions({ queryKey: ['documents', projectId], queryFn: () => loadDocuments(projectId) })

export const documentQuery = (documentId: string) =>
  queryOptions({
    queryKey: ['document', documentId],
    queryFn: () => loadDocument(documentId),
    staleTime: 0,
  })

export const createDocument = (projectId: string, json: CreateDocumentInput = {}) =>
  readJson(listRoute.$post({ param: { projectId }, json }))

export const saveDocument = (documentId: string, json: SaveDocumentInput) =>
  readJson(route.$put({ param: { documentId }, json }))

export const arrangeDocument = (documentId: string, json: ArrangeDocumentInput) =>
  readJson(route.$patch({ param: { documentId }, json }))

const loadDeleted = (projectId: string) =>
  readJson(api.projects[':projectId']['deleted-documents'].$get({ param: { projectId } }))

export type DeletedDocument = Awaited<ReturnType<typeof loadDeleted>>[number]

export const deletedDocumentsQuery = (projectId: string) =>
  queryOptions({
    queryKey: ['documents', projectId, 'deleted'],
    queryFn: () => loadDeleted(projectId),
  })

export const restoreDocument = (documentId: string) =>
  readJson(route.restore.$post({ param: { documentId } }))

const loadVersions = (documentId: string) =>
  readJson(route.versions.$get({ param: { documentId } }))

export type DocumentVersion = Awaited<ReturnType<typeof loadVersions>>[number]

export const versionsQuery = (documentId: string) =>
  queryOptions({
    queryKey: ['document', documentId, 'versions'],
    queryFn: () => loadVersions(documentId),
    staleTime: 0,
  })

export const versionQuery = (documentId: string, versionId: string) =>
  queryOptions({
    queryKey: ['document', documentId, 'versions', versionId],
    queryFn: () =>
      readJson(route.versions[':versionId'].$get({ param: { documentId, versionId } })),
  })

export const restoreVersion = (documentId: string, versionId: string) =>
  readJson(route.versions[':versionId'].restore.$post({ param: { documentId, versionId } }))

export const uploadImage = (projectId: string, file: File) =>
  readJson(
    api.projects[':projectId'].images.$post(
      { param: { projectId } },
      { headers: { 'content-type': file.type }, init: { body: file } },
    ),
  )

export const deleteDocument = (documentId: string) =>
  readJson(route.$delete({ param: { documentId } }))
