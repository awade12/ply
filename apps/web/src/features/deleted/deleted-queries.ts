import { type QueryClient, queryOptions } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { api } from '../../shared/api/client.ts'

const issueRoute = api.issues[':issueId']
const projectRoute = api.projects[':projectId']

export const deletedQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['deleted', organizationId],
    queryFn: () =>
      readJson(api.workspaces[':organizationId'].deleted.$get({ param: { organizationId } })),
    staleTime: 0,
  })

export const deleteIssue = (issueId: string) => readJson(issueRoute.$delete({ param: { issueId } }))

export const restoreIssue = (issueId: string) =>
  readJson(issueRoute.restore.$post({ param: { issueId } }))

export const deleteProject = (projectId: string) =>
  readJson(projectRoute.$delete({ param: { projectId } }))

export const restoreProject = (projectId: string) =>
  readJson(projectRoute.restore.$post({ param: { projectId } }))

const changedKeys = [
  'deleted',
  'issues',
  'issue',
  'moves',
  'unsorted',
  'unsorted-counts',
  'recap',
  'cycles',
  'projects',
  'documents',
  'document',
]

export async function reloadAfterDeleting(client: QueryClient) {
  client.removeQueries({ queryKey: ['issue'], type: 'inactive' })
  await Promise.all(changedKeys.map((key) => client.invalidateQueries({ queryKey: [key] })))
}
