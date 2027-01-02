import type { Issue, Workspace } from '../api/work.ts'

export type IssueContext = { workspace: Workspace; userId: string }

export function findTeamOf({ workspace }: IssueContext, issue: Pick<Issue, 'teamId'>) {
  const team = workspace.teams.find(({ id }) => id === issue.teamId)
  return { code: team?.code ?? '', stuckAfterDays: team?.stuckAfterDays ?? null }
}
