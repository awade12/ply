import { queryOptions } from '@tanstack/react-query'
import type { SortChoice, UndoSortInput } from '@tracker/contract'
import { api, readJson } from '../../../shared/api/client.ts'

const loadUnsorted = (teamId: string) =>
  readJson(api.teams[':teamId'].unsorted.$get({ param: { teamId } }))

export type UnsortedIssue = Awaited<ReturnType<typeof loadUnsorted>>[number]

export const unsortedQuery = (teamId: string) =>
  queryOptions({
    queryKey: ['unsorted', teamId],
    queryFn: () => loadUnsorted(teamId),
    staleTime: 0,
  })

export const unsortedCountsQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['unsorted-counts', organizationId],
    queryFn: () =>
      readJson(api.workspaces[':organizationId'].unsorted.$get({ param: { organizationId } })),
  })

export const holdingQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['moves', organizationId, 'counts'],
    queryFn: () =>
      readJson(api.moves[':organizationId'].counts.$get({ param: { organizationId } })),
  })

export const sendSort = (issueId: string, json: SortChoice) =>
  readJson(api.issues[':issueId'].sort.$post({ param: { issueId }, json }))

export const sendUndo = (issueId: string, json: UndoSortInput) =>
  readJson(api.issues[':issueId'].unsort.$post({ param: { issueId }, json }))
