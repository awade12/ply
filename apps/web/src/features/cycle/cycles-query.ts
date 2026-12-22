import { queryOptions, useQuery } from '@tanstack/react-query'
import type { FinishCycleInput, StartCycleInput } from '@tracker/contract'
import { api, readJson } from '../../shared/api/client.ts'
import { formatDay, readDay } from '../../shared/date/days.ts'

const route = api.teams[':teamId'].cycles

const loadCycles = (teamId: string) => readJson(route.$get({ param: { teamId } }))

export type Cycle = Awaited<ReturnType<typeof loadCycles>>[number]

export const cyclesQuery = (teamId: string) =>
  queryOptions({ queryKey: ['cycles', teamId], queryFn: () => loadCycles(teamId) })

export function useOpenCycle(teamId: string) {
  return useQuery(cyclesQuery(teamId)).data?.find(({ finishedAt }) => !finishedAt)
}

export const startCycle = (teamId: string, json: StartCycleInput) =>
  readJson(route.$post({ param: { teamId }, json }))

export const finishCycle = (cycleId: string, json: FinishCycleInput) =>
  readJson(api.cycles[':cycleId'].finish.$post({ param: { cycleId }, json }))

export const describeDates = ({ startsOn, endsOn }: Cycle) =>
  `${formatDay(readDay(startsOn))} to ${formatDay(readDay(endsOn))}`
