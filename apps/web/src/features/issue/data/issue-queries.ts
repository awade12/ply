import { queryOptions } from '@tanstack/react-query'
import type { CreateIssueInput } from '@tracker/contract'
import { api, readJson } from '../../../shared/api/client.ts'

const loadIssues = (teamId: string) =>
  readJson(api.teams[':teamId'].issues.$get({ param: { teamId } }))

export type Issue = Awaited<ReturnType<typeof loadIssues>>[number]

export const issuesQuery = (teamId: string) =>
  queryOptions({ queryKey: ['issues', teamId], queryFn: () => loadIssues(teamId) })

export const projectIssuesQuery = (projectId: string) =>
  queryOptions({
    queryKey: ['issues', projectId],
    queryFn: () => readJson(api.projects[':projectId'].issues.$get({ param: { projectId } })),
  })

const loadIssue = (teamId: string, number: string) =>
  readJson(api.teams[':teamId'].issues[':number'].$get({ param: { teamId, number } }))

export type IssueDetail = Awaited<ReturnType<typeof loadIssue>>
export type IssueEvent = IssueDetail['events'][number]

export const issueQuery = (teamId: string, number: string) =>
  queryOptions({
    queryKey: ['issue', teamId, number],
    queryFn: () => loadIssue(teamId, number),
    staleTime: 0,
  })

export type CreatedIssue = Awaited<ReturnType<typeof createIssue>>

export const createIssue = (teamId: string, json: CreateIssueInput) =>
  readJson(api.teams[':teamId'].issues.$post({ param: { teamId }, json }))

export const uploadIssueImage = (teamId: string, file: File) =>
  readJson(
    api.teams[':teamId'].images.$post(
      { param: { teamId } },
      { headers: { 'content-type': file.type }, init: { body: file } },
    ),
  )
