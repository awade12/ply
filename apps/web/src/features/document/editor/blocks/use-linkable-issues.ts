// A project's docs offer that project's issues. A note without a project can show any issue in the workspace.
import { useQueries, useQuery } from '@tanstack/react-query'
import type { IssueContext } from '../../../issue/data/issue-context.ts'
import { type Issue, issuesQuery, projectIssuesQuery } from '../../../issue/data/issue-queries.ts'

type Loaded = { data?: Issue[] }

const joinIssues = (results: Loaded[]) =>
  results.every(({ data }) => data) ? results.flatMap(({ data }) => data ?? []) : undefined

export function useLinkableIssues(projectId: string | null, { workspace }: IssueContext) {
  const { data: own } = useQuery({
    ...projectIssuesQuery(projectId ?? ''),
    enabled: projectId !== null,
  })
  const everyIssue = useQueries({
    queries: projectId ? [] : workspace.teams.map(({ id }) => issuesQuery(id)),
    combine: joinIssues,
  })
  return projectId ? own : everyIssue
}
