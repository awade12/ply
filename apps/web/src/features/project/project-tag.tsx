import { useQuery } from '@tanstack/react-query'
import type { ProjectColor } from '@tracker/contract'
import { tagColors } from '../../shared/color/tag-colors.ts'
import type { Workspace } from '../team/workspace-queries.ts'
import { projectsQuery } from './projects-query.ts'

export function ProjectMark({ color }: { color?: ProjectColor }) {
  return (
    <span className="grid size-4 shrink-0 place-items-center">
      <span
        className={`size-2.5 rounded-[3px] ${color ? tagColors[color] : 'border border-dashed border-ink-muted'}`}
      />
    </span>
  )
}

export function useProjects(workspace: Workspace) {
  return useQuery(projectsQuery(workspace.id)).data ?? []
}

export function useProjectChoices(workspace: Workspace) {
  return [
    ...useProjects(workspace).map(({ id, name, color }) => ({
      value: id as string | null,
      label: name,
      mark: <ProjectMark color={color} />,
    })),
    { value: null, label: 'No project', mark: <ProjectMark /> },
  ]
}

type ProjectTagProps = { workspace: Workspace; projectId: string | null }

export function ProjectTag({ workspace, projectId }: ProjectTagProps) {
  const project = useProjects(workspace).find(({ id }) => id === projectId)
  if (!project) return null
  return (
    <span className="flex min-w-0 items-center gap-1 text-xs text-ink-soft">
      <ProjectMark color={project.color} />
      <span className="max-w-40 truncate">{project.name}</span>
    </span>
  )
}
