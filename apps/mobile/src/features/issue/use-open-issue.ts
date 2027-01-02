import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { issueQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'

export function useOpenIssue() {
  const { team: code, number } = useLocalSearchParams<{ team: string; number: string }>()
  const { api, workspace } = useWork()
  const team = workspace.teams.find((each) => each.code === code)
  const query = useQuery({
    ...issueQuery(api, team?.id ?? '', number),
    enabled: Boolean(team),
  })
  return { ...query, name: `${code}-${number}`, path: `/${workspace.slug}/${code}/${number}`, team }
}
