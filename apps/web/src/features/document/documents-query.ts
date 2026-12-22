import { queryOptions } from '@tanstack/react-query'
import type {
  ArrangeDocumentInput,
  CreateDocumentInput,
  SaveDocumentInput,
} from '@tracker/contract'
import { api, readJson } from '../../shared/api/client.ts'

const projectRoute = api.projects[':projectId']
const workspaceRoute = api.workspaces[':organizationId']
const route = api.documents[':documentId']

export type DocsPlace = { organizationId: string; projectId: string | null }

const readPlaceKey = ({ organizationId, projectId }: DocsPlace) => projectId ?? organizationId

const loadDocuments = ({ organizationId, projectId }: DocsPlace) =>
  projectId
    ? readJson(projectRoute.documents.$get({ param: { projectId } }))
    : readJson(workspaceRoute.documents.$get({ param: { organizationId } }))
const loadDocument = (documentId: string) => readJson(route.$get({ param: { documentId } }))

export type DocumentSummary = Awaited<ReturnType<typeof loadDocuments>>[number]
export type OpenDocument = Awaited<ReturnType<typeof loadDocument>>

export const documentsQuery = (place: DocsPlace) =>
  queryOptions({
    queryKey: ['documents', readPlaceKey(place)],
    queryFn: () => loadDocuments(place),
  })

export const documentQuery = (documentId: string) =>
  queryOptions({
    queryKey: ['document', documentId],
    queryFn: () => loadDocument(documentId),
    staleTime: 0,
  })

export const createDocument = (
  { organizationId, projectId }: DocsPlace,
  json: CreateDocumentInput = {},
) =>
  projectId
    ? readJson(projectRoute.documents.$post({ param: { projectId }, json }))
    : readJson(workspaceRoute.documents.$post({ param: { organizationId }, json }))

export const saveDocument = (documentId: string, json: SaveDocumentInput) =>
  readJson(route.$put({ param: { documentId }, json }))

export const arrangeDocument = (documentId: string, json: ArrangeDocumentInput) =>
  readJson(route.$patch({ param: { documentId }, json }))

const loadDeleted = ({ organizationId, projectId }: DocsPlace) =>
  projectId
    ? readJson(projectRoute['deleted-documents'].$get({ param: { projectId } }))
    : readJson(workspaceRoute['deleted-documents'].$get({ param: { organizationId } }))

export type DeletedDocument = Awaited<ReturnType<typeof loadDeleted>>[number]

export const deletedDocumentsQuery = (place: DocsPlace) =>
  queryOptions({
    queryKey: ['documents', readPlaceKey(place), 'deleted'],
    queryFn: () => loadDeleted(place),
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

export const uploadImage = (documentId: string, file: File) =>
  readJson(
    route.images.$post(
      { param: { documentId } },
      { headers: { 'content-type': file.type }, init: { body: file } },
    ),
  )

export const deleteDocument = (documentId: string) =>
  readJson(route.$delete({ param: { documentId } }))
