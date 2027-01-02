// Opens the issues that wait for you ahead of time, so they're there to read on a train.
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useLastTeam } from '../../shared/data/last-team.ts'
import { cyclesQuery, issueQuery, issuesQuery, movesQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'

const maxIssues = 20
const freshFor = 10 * 60 * 1000

export function usePrepareMoves() {
  const { api, workspace } = useWork()
  const client = useQueryClient()
  const { data: moves } = useQuery(movesQuery(api, workspace.id))
  const { team } = useLastTeam()
  const teamId = team?.id

  useEffect(() => {
    if (teamId) {
      void client.prefetchQuery({ ...issuesQuery(api, teamId), staleTime: freshFor })
      void client.prefetchQuery({ ...cyclesQuery(api, teamId), staleTime: freshFor })
    }
    for (const { issue } of moves?.yours.slice(0, maxIssues) ?? []) {
      const query = issueQuery(api, issue.teamId, String(issue.number))
      void client.prefetchQuery({ ...query, staleTime: freshFor })
    }
  }, [client, api, moves, teamId])
}
