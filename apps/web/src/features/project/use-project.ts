import { useSuspenseQuery } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { useWorkspace } from '../team/use-workspace.ts'
import { projectsQuery } from './projects-query.ts'

export function useProject(params: { workspace: string; project: string }) {
  const workspace = useWorkspace(params.workspace)
  const { data: projects } = useSuspenseQuery(projectsQuery(workspace.id))
  const project = projects.find(({ id }) => id === params.project)
  if (!project) throw notFound()
  return { workspace, project }
}
