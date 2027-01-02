import { useQuery } from '@tanstack/react-query'
import type { Team } from '@tracker/client'
import { router } from 'expo-router'
import { unsortedCountsQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'
import { PlaceLine } from '../../shared/page/place-line.tsx'
import { CycleLine } from '../cycle/cycle-line.tsx'
import { useProjects } from '../project/use-projects.ts'

export function WorkPlaces({ team }: { team: Team }) {
  const { api, workspace } = useWork()
  const { data: projects = [] } = useProjects()
  const { data: counts = [] } = useQuery(unsortedCountsQuery(api, workspace.id))
  const unsorted = counts.find(({ teamId }) => teamId === team.id)?.count ?? 0
  return (
    <>
      <CycleLine team={team} />
      {unsorted > 0 && (
        <PlaceLine
          icon="sort"
          name="Sort"
          text={`${unsorted} left`}
          onPress={() => router.push({ pathname: '/sort/[team]', params: { team: team.code } })}
        />
      )}
      {projects.length > 0 && (
        <PlaceLine
          icon="project"
          name="Projects"
          text={String(projects.length)}
          onPress={() => router.push('/projects')}
        />
      )}
    </>
  )
}
