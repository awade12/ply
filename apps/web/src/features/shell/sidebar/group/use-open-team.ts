// The sidebar shows the team of the page you're on. Pages without a team keep the last one.

import { useParams } from '@tanstack/react-router'
import type { Project, Workspace } from '@tracker/client'
import { useEffect } from 'react'

export function useOpenTeam({ id: workspaceId, teams }: Workspace, projects: Project[]) {
  const params = useParams({ strict: false })
  const storageKey = `open-team:${workspaceId}`
  const last = teams.find(({ id }) => id === localStorage.getItem(storageKey))
  const projectTeams = projects.find(({ id }) => id === params.project)?.teamIds ?? []
  const isLastFitting = projectTeams.length === 0 || (last && projectTeams.includes(last.id))
  const team =
    teams.find(({ code }) => code === params.team) ??
    (isLastFitting ? last : teams.find(({ id }) => projectTeams.includes(id))) ??
    teams[0]
  const teamId = team?.id

  useEffect(() => {
    if (teamId) localStorage.setItem(storageKey, teamId)
  }, [storageKey, teamId])

  return team
}
