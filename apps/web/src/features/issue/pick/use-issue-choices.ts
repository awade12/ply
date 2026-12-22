import { useQuery } from '@tanstack/react-query'
import { hasEveryWord } from '../../quick-menu/list/match-text.tsx'
import { findTeamOf, type IssueContext } from '../data/issue-context.ts'
import { type Issue, issuesQuery } from '../data/issue-queries.ts'

const maxShown = 50

export function useIssueChoices(
  teamId: string,
  context: IssueContext,
  words: string,
  canChoose: (issue: Issue) => boolean,
) {
  const { data: issues } = useQuery({ ...issuesQuery(teamId), enabled: Boolean(teamId) })
  return issues
    ?.filter(
      (issue) =>
        canChoose(issue) &&
        hasEveryWord(`${findTeamOf(context, issue).code}-${issue.number} ${issue.title}`, words),
    )
    .slice(0, maxShown)
}
