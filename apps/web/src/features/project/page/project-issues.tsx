import { useSuspenseQuery } from '@tanstack/react-query'
import type { IssueStatus } from '@tracker/contract'
import { useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { NewIssueDialog } from '../../issue/create/new-issue-dialog.tsx'
import type { IssueStart } from '../../issue/create/new-issue-form.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { projectIssuesQuery } from '../../issue/data/issue-queries.ts'
import { EmptyList } from '../../issue/list/empty-list.tsx'
import { useCreateShortcut } from '../../issue/use-create-shortcut.ts'
import { ActiveFilters } from '../../issue/view/filter/active-filters.tsx'
import { IssueView } from '../../issue/view/issue-view.tsx'
import { ViewButtons } from '../../issue/view/view-buttons.tsx'
import { hasFilters, type ViewSearch } from '../../issue/view/view-search.ts'
import type { Project } from '../projects-query.ts'
import { ProjectShell } from './project-shell.tsx'

type ProjectIssuesProps = {
  project: Project
  context: IssueContext
  search: ViewSearch
  onSearch: (search: ViewSearch) => void
}

export function ProjectIssues({ project, context, search, onSearch }: ProjectIssuesProps) {
  const { data: issues } = useSuspenseQuery(projectIssuesQuery(project.id))
  const [start, setStart] = useState<IssueStart>()
  const [team] = context.workspace.teams

  function create(status: IssueStatus = 'todo') {
    if (team) setStart({ team, status, projectId: project.id })
  }
  useCreateShortcut(create)

  return (
    <ProjectShell
      workspace={context.workspace}
      project={project}
      actions={
        <>
          {issues.length > 0 && (
            <ViewButtons context={context} search={search} onChange={onSearch} hidden="project" />
          )}
          <Button
            look="main"
            size="icon"
            aria-label="New issue"
            title="New issue (C)"
            onClick={() => create()}
          >
            <Icon name="plus" />
          </Button>
        </>
      }
      filters={
        issues.length > 0 &&
        hasFilters(search) && (
          <ActiveFilters context={context} search={search} onChange={onSearch} />
        )
      }
    >
      {issues.length > 0 ? (
        <IssueView issues={issues} context={context} search={search} onCreate={create} />
      ) : (
        <EmptyList onCreate={() => create()} />
      )}
      <NewIssueDialog context={context} start={start} onClose={() => setStart(undefined)} />
    </ProjectShell>
  )
}
