import type { Workspace } from '../../team/workspace-queries.ts'
import type { Issue } from './issue-queries.ts'

export type IssueContext = { workspace: Workspace; userId: string }

export function findTeamOf({ workspace }: IssueContext, issue: Pick<Issue, 'teamId'>) {
  const team = workspace.teams.find(({ id }) => id === issue.teamId)
  return { code: team?.code ?? '', stuckAfterDays: team?.stuckAfterDays ?? null }
}
