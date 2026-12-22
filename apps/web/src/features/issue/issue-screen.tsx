import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { IssueStatus } from '@tracker/contract'
import { useState } from 'react'
import { Segments } from '../../shared/navigation/segments.tsx'
import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { AppShell } from '../shell/app-shell.tsx'
import type { Team } from '../team/workspace-queries.ts'
import { NewIssueDialog } from './create/new-issue-dialog.tsx'
import type { IssueStart } from './create/new-issue-form.tsx'
import type { IssueContext } from './data/issue-context.ts'
import { issuesQuery } from './data/issue-queries.ts'
import { EmptyList } from './list/empty-list.tsx'
import { useCreateShortcut } from './use-create-shortcut.ts'
import { ActiveFilters } from './view/filter/active-filters.tsx'
import { IssueView } from './view/issue-view.tsx'
import { SaveView } from './view/saved/save-view.tsx'
import { ViewTitle } from './view/saved/view-title.tsx'
import { ViewButtons } from './view/view-buttons.tsx'
import { hasFilters, isSameView, type ViewSearch } from './view/view-search.ts'

const scopeChoices = [
  { value: 'all' as const, label: 'All' },
  { value: 'active' as const, label: 'Active' },
  { value: 'backlog' as const, label: 'Backlog' },
]

type IssueScreenProps = {
  team: Team
  context: IssueContext
  search: ViewSearch
  onSearch: (search: ViewSearch) => void
}

export function IssueScreen({ team, context, search, onSearch }: IssueScreenProps) {
  const { data: issues } = useSuspenseQuery(issuesQuery(team.id))
  const [start, setStart] = useState<IssueStart>()
  const view = context.workspace.views.find(({ id }) => id === search.view)
  const isChanged = view !== undefined && !isSameView(search, view.filters)
  const defaultStatus = search.scope === 'backlog' ? 'backlog' : 'todo'
  const create = (status: IssueStatus = defaultStatus) => setStart({ team, status })
  useCreateShortcut(create)

  return (
    <AppShell
      isSeamless
      workspace={context.workspace}
      toolbar={
        issues.length > 0 &&
        (hasFilters(search) || isChanged) && (
          <>
            <ActiveFilters context={context} search={search} onChange={onSearch} />
            <SaveView
              team={team}
              view={view}
              context={context}
              search={search}
              onChange={onSearch}
            />
          </>
        )
      }
      header={
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 @xl:flex-nowrap">
          <div className="flex h-12 min-w-0 items-center gap-2">
            <span className="truncate text-ink-soft">{team.name}</span>
            <span className="text-ink-muted">›</span>
            {view ? (
              <ViewTitle
                key={view.id}
                view={view}
                onDeleted={() => onSearch({ ...search, view: undefined })}
              />
            ) : (
              <h1>Issues</h1>
            )}
          </div>
          {issues.length > 0 && (
            <div className="@max-xl:order-1 @max-xl:mb-1 @max-xl:-ml-9 @max-xl:basis-full @xl:ml-4">
              <Segments
                label="Show"
                value={search.scope ?? 'all'}
                choices={scopeChoices}
                onChange={(scope) =>
                  onSearch({ ...search, scope: scope === 'all' ? undefined : scope })
                }
              />
            </div>
          )}
          <div className="ml-auto flex h-12 shrink-0 items-center gap-1.5">
            {issues.length > 0 && (
              <ViewButtons context={context} search={search} onChange={onSearch} />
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
          </div>
        </div>
      }
    >
      {issues.length > 0 ? (
        <IssueView issues={issues} context={context} search={search} onCreate={create} />
      ) : (
        <EmptyList onCreate={() => create()}>
          <Link
            to="/$workspace/settings/import"
            params={{ workspace: context.workspace.slug }}
            search={{ team: team.code }}
            className="flex h-8 items-center rounded-[7px] px-3 text-ink-soft transition-colors hover:bg-selected hover:text-ink"
          >
            Import from Linear
          </Link>
        </EmptyList>
      )}
      <NewIssueDialog context={context} start={start} onClose={() => setStart(undefined)} />
    </AppShell>
  )
}
