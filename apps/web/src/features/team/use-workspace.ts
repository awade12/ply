import { useSuspenseQuery } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import type { Workspace } from '@tracker/client'
import { workspacesQuery } from './workspace-queries.ts'

export function findWorkspace(workspaces: Workspace[], slug: string) {
  const workspace = workspaces.find((candidate) => candidate.slug === slug)
  if (!workspace) throw notFound()
  return workspace
}

export function findTeam(workspace: Workspace, code: string) {
  const team = workspace.teams.find((candidate) => candidate.code === code)
  if (!team) throw notFound()
  return team
}

export function useWorkspace(slug: string) {
  const { data: workspaces } = useSuspenseQuery(workspacesQuery)
  return findWorkspace(workspaces, slug)
}
