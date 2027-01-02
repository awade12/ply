// Issues go up in parts. If one part fails, trying again skips whatever already arrived,
// and uses the teams that were already created.

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import {
  maxImportedAtOnce,
  maxWaitsAtOnce,
  type planImport,
  splitIssueKey,
} from '@tracker/contract'
import { useRef, useState } from 'react'
import { api } from '../../shared/api/client.ts'
import { createTeam } from '../team/create-workspace.ts'

type ImportPlan = ReturnType<typeof planImport>

export type Destination = {
  linearCode: string
  teamId: string | null
  newTeam: { name: string; code: string }
}

type ImportRequest = { plan: ImportPlan; destinations: Destination[] }

function splitInParts<Item>(items: Item[], size: number) {
  const count = Math.ceil(items.length / size)
  return Array.from({ length: count }, (_, index) => items.slice(index * size, (index + 1) * size))
}

export function useImport(organizationId: string) {
  const queryClient = useQueryClient()
  const [sentCount, setSentCount] = useState(0)
  const createdTeams = useRef(new Map<string, string>())
  const createdKeys = useRef(new Set<string>())

  async function findTeam({ linearCode, teamId, newTeam }: Destination) {
    const known = teamId ?? createdTeams.current.get(linearCode)
    if (known) return known
    const { id } = await createTeam({ organizationId, ...newTeam })
    createdTeams.current.set(linearCode, id)
    return id
  }

  async function sendIssues(
    teamId: string,
    { projects }: ImportPlan,
    issues: ImportPlan['issues'],
  ) {
    const names = new Set(issues.map(({ projectName }) => projectName))
    const json = { issues, projects: projects.filter(({ name }) => names.has(name)) }
    const saved = await readJson(api.teams[':teamId'].import.$post({ param: { teamId }, json }))
    for (const key of saved.createdKeys) createdKeys.current.add(key)
    setSentCount((count) => count + issues.length)
    return { createdCount: saved.createdKeys.length, skippedCount: saved.skippedCount }
  }

  async function sendWaits(teamIds: string[], { waits }: ImportPlan) {
    const fresh = waits.filter(({ key }) => createdKeys.current.has(key))
    for (const part of splitInParts(fresh, maxWaitsAtOnce)) {
      const param = { organizationId }
      const json = { teamIds, waits: part }
      await readJson(api.workspaces[':organizationId'].import.waits.$post({ param, json }))
    }
  }

  const send = useMutation({
    mutationFn: async ({ plan, destinations }: ImportRequest) => {
      setSentCount(0)
      const groups = Map.groupBy(plan.issues, ({ key }) => splitIssueKey(key).teamCode)
      const results = new Map<string, { createdCount: number; skippedCount: number }>()
      for (const destination of destinations) {
        const issues = groups.get(destination.linearCode)
        if (!issues) continue
        const teamId = await findTeam(destination)
        const total = results.get(teamId) ?? { createdCount: 0, skippedCount: 0 }
        results.set(teamId, total)
        for (const part of splitInParts(issues, maxImportedAtOnce)) {
          const saved = await sendIssues(teamId, plan, part)
          total.createdCount += saved.createdCount
          total.skippedCount += saved.skippedCount
        }
      }
      await sendWaits([...results.keys()], plan)
      return [...results].map(([teamId, counts]) => ({ teamId, ...counts }))
    },
    onSettled: () => queryClient.invalidateQueries(),
  })
  return { ...send, sentCount }
}
