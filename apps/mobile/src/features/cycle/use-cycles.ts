import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type Cycle, describeToday, findOpenCycle, readJson, type Team } from '@tracker/client'
import type { FinishCycleInput } from '@tracker/contract'
import { cyclesQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'

export function useCycles(team: Team | undefined) {
  const { api } = useWork()
  const query = useQuery({
    ...cyclesQuery(api, team?.id ?? ''),
    enabled: Boolean(team?.hasCycles),
  })
  return { ...query, cycle: team?.hasCycles ? findOpenCycle(query.data) : undefined }
}

export function useStartCycle(teamId: string) {
  const { api } = useWork()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (weeks: number) =>
      readJson(
        api.teams[':teamId'].cycles.$post({
          param: { teamId },
          json: { startsOn: describeToday(), weeks },
        }),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['cycles'] }),
  })
}

export function useFinishCycle({ id }: Cycle) {
  const { api } = useWork()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (leftovers: FinishCycleInput['leftovers']) =>
      readJson(
        api.cycles[':cycleId'].finish.$post({
          param: { cycleId: id },
          json: { today: describeToday(), leftovers },
        }),
      ),
    onSettled: () => queryClient.invalidateQueries(),
  })
}
