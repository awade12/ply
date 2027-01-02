import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { type Client, readJson } from '@tracker/client'
import type { SearchPlace } from '@tracker/contract'

export const userQuery = (api: Client) =>
  queryOptions({ queryKey: ['user'], queryFn: () => readJson(api.phone.user.$get()) })

export const workspacesQuery = (api: Client) =>
  queryOptions({ queryKey: ['workspaces'], queryFn: () => readJson(api.workspaces.$get()) })

export const movesQuery = (api: Client, organizationId: string) =>
  queryOptions({
    queryKey: ['moves', organizationId],
    queryFn: () => readJson(api.moves[':organizationId'].$get({ param: { organizationId } })),
  })

export const issuesQuery = (api: Client, teamId: string) =>
  queryOptions({
    queryKey: ['issues', teamId],
    queryFn: () => readJson(api.teams[':teamId'].issues.$get({ param: { teamId } })),
  })

export const issueQuery = (api: Client, teamId: string, number: string) =>
  queryOptions({
    queryKey: ['issue', teamId, number],
    queryFn: () =>
      readJson(api.teams[':teamId'].issues[':number'].$get({ param: { teamId, number } })),
  })

export const projectsQuery = (api: Client, organizationId: string) =>
  queryOptions({
    queryKey: ['projects', organizationId],
    queryFn: () =>
      readJson(api.workspaces[':organizationId'].projects.$get({ param: { organizationId } })),
  })

export const projectIssuesQuery = (api: Client, projectId: string) =>
  queryOptions({
    queryKey: ['issues', projectId],
    queryFn: () => readJson(api.projects[':projectId'].issues.$get({ param: { projectId } })),
  })

export const projectDocsQuery = (api: Client, projectId: string) =>
  queryOptions({
    queryKey: ['documents', projectId],
    queryFn: () => readJson(api.projects[':projectId'].documents.$get({ param: { projectId } })),
  })

export const unsortedQuery = (api: Client, teamId: string) =>
  queryOptions({
    queryKey: ['unsorted', teamId],
    queryFn: () => readJson(api.teams[':teamId'].unsorted.$get({ param: { teamId } })),
    staleTime: 0,
  })

export const unsortedCountsQuery = (api: Client, organizationId: string) =>
  queryOptions({
    queryKey: ['unsorted-counts', organizationId],
    queryFn: () =>
      readJson(api.workspaces[':organizationId'].unsorted.$get({ param: { organizationId } })),
  })

export const holdingQuery = (api: Client, organizationId: string) =>
  queryOptions({
    queryKey: ['holding', organizationId],
    queryFn: () =>
      readJson(api.moves[':organizationId'].counts.$get({ param: { organizationId } })),
  })

export const cyclesQuery = (api: Client, teamId: string) =>
  queryOptions({
    queryKey: ['cycles', teamId],
    queryFn: () => readJson(api.teams[':teamId'].cycles.$get({ param: { teamId } })),
  })

export const notesQuery = (api: Client, organizationId: string) =>
  queryOptions({
    queryKey: ['documents', organizationId],
    queryFn: () =>
      readJson(api.workspaces[':organizationId'].documents.$get({ param: { organizationId } })),
  })

export const noteQuery = (api: Client, documentId: string) =>
  queryOptions({
    queryKey: ['document', documentId],
    queryFn: () => readJson(api.documents[':documentId'].$get({ param: { documentId } })),
    staleTime: 0,
  })

export const searchQuery = (
  api: Client,
  organizationId: string,
  words: string,
  place: SearchPlace,
) =>
  queryOptions({
    queryKey: ['search', organizationId, words, place],
    queryFn: () =>
      readJson(
        api.workspaces[':organizationId'].search.$get({
          param: { organizationId },
          query: { words, place },
        }),
      ),
    gcTime: 60_000,
    placeholderData: keepPreviousData,
    enabled: words !== '',
  })

export const assistantQuery = (api: Client, organizationId: string) =>
  queryOptions({
    queryKey: ['assistant', organizationId],
    queryFn: () =>
      readJson(api.workspaces[':organizationId'].assistant.$get({ param: { organizationId } })),
  })

export const chatQuery = (api: Client, organizationId: string) =>
  queryOptions({
    queryKey: ['assistant-chat', organizationId],
    queryFn: () =>
      readJson(
        api.workspaces[':organizationId'].assistant.chat.$get({ param: { organizationId } }),
      ),
  })
