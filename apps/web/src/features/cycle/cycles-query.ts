import { queryOptions, useQuery } from '@tanstack/react-query'
import { findOpenCycle, readJson } from '@tracker/client'
import type { FinishCycleInput, StartCycleInput } from '@tracker/contract'
import { api } from '../../shared/api/client.ts'

const route = api.teams[':teamId'].cycles

const loadCycles = (teamId: string) => readJson(route.$get({ param: { teamId } }))

export const cyclesQuery = (teamId: string) =>
  queryOptions({ queryKey: ['cycles', teamId], queryFn: () => loadCycles(teamId) })

export function useOpenCycle(teamId: string) {
  return findOpenCycle(useQuery(cyclesQuery(teamId)).data)
}

export const startCycle = (teamId: string, json: StartCycleInput) =>
  readJson(route.$post({ param: { teamId }, json }))

export const finishCycle = (cycleId: string, json: FinishCycleInput) =>
  readJson(api.cycles[':cycleId'].finish.$post({ param: { cycleId }, json }))
