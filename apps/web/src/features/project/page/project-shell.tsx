import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { TabLink } from '../../../shared/navigation/tab-link.tsx'
import { AppShell } from '../../shell/app-shell.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { ProjectMark } from '../project-tag.tsx'
import type { Project } from '../projects-query.ts'

type ProjectShellProps = {
  workspace: Workspace
  project: Project
  actions?: ReactNode
  filters?: ReactNode
  children: ReactNode
}

const inexact = { includeSearch: false }
const exact = { exact: true, includeSearch: false }

export function ProjectShell(props: ProjectShellProps) {
  const { workspace, project, actions, filters, children } = props
  const params = { workspace: workspace.slug, project: project.id }
  return (
    <AppShell
      isSeamless
      workspace={workspace}
      toolbar={filters}
      header={
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 @3xl:flex-nowrap">
          <div className="flex h-12 min-w-0 items-center gap-2 @max-3xl:grow @max-3xl:basis-1/2">
            <Link
              to="/$workspace/projects"
              params={{ workspace: workspace.slug }}
              className="text-ink-soft hover:text-ink @max-md:hidden"
            >
              Projects
            </Link>
            <span className="text-ink-muted @max-md:hidden">›</span>
            <ProjectMark color={project.color} />
            <span className="min-w-0 truncate">{project.name}</span>
          </div>
          <nav
            aria-label="Project"
            className="flex shrink-0 gap-5 @max-3xl:order-1 @max-3xl:mb-1 @max-3xl:-ml-6.5 @max-3xl:basis-full @3xl:mr-auto @3xl:ml-8"
          >
            <TabLink to="/$workspace/projects/$project" params={params} activeOptions={exact}>
              Overview
            </TabLink>
            <TabLink
              to="/$workspace/projects/$project/issues"
              params={params}
              activeOptions={inexact}
            >
              Issues
            </TabLink>
            <TabLink
              to="/$workspace/projects/$project/docs"
              params={params}
              preload="render"
              activeOptions={inexact}
            >
              Docs
            </TabLink>
          </nav>
          <div className="flex shrink-0 items-center gap-1.5">{actions}</div>
        </div>
      }
    >
      {children}
    </AppShell>
  )
}
