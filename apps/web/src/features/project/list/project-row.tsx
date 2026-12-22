import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { formatDay, readDay } from '../../../shared/date/days.ts'
import { rise } from '../../../shared/motion/transitions.ts'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { projectStatusLabels } from '../project-choices.tsx'
import { ProjectMark } from '../project-tag.tsx'
import type { Project } from '../projects-query.ts'

const percent = 100

export function ProjectRow({ project, workspace }: { project: Project; workspace: Workspace }) {
  const lead = workspace.people.find(({ id }) => id === project.leadId)
  const share = project.issueCount ? project.doneCount / project.issueCount : 0
  return (
    <motion.li variants={rise} className="border-b border-line">
      <Link
        to="/$workspace/projects/$project"
        params={{ workspace: workspace.slug, project: project.id }}
        className="flex min-h-14 items-center gap-3 px-5 py-2.5 transition-colors hover:bg-popup"
      >
        <ProjectMark color={project.color} />
        <span className="min-w-0 flex-1">
          <span className="block truncate">{project.name}</span>
          {project.summary && (
            <span className="block truncate font-normal text-ink-muted">{project.summary}</span>
          )}
        </span>
        <span className="w-24 text-ink-soft @max-3xl:hidden">
          {projectStatusLabels[project.status]}
        </span>
        <span className="w-24 font-normal text-ink-muted @max-3xl:hidden">
          {project.dueOn && `Due ${formatDay(readDay(project.dueOn))}`}
        </span>
        <span aria-hidden="true" className="h-1 w-24 rounded-full bg-chip @max-2xl:hidden">
          <span
            style={{ width: `${share * percent}%` }}
            className="block h-full rounded-full bg-accent"
          />
        </span>
        <span className="w-16 text-right font-normal text-ink-soft tabular-nums">
          {project.doneCount} of {project.issueCount}
        </span>
        <Avatar person={lead} />
      </Link>
    </motion.li>
  )
}
