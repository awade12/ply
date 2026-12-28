import { useSuspenseQuery } from '@tanstack/react-query'
import type { IssueStatus } from '@tracker/contract'
import { useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { NewIssueDialog } from '../issue/create/new-issue-dialog.tsx'
import type { IssueStart } from '../issue/create/new-issue-form.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { issuesQuery } from '../issue/data/issue-queries.ts'
import { useCreateShortcut } from '../issue/use-create-shortcut.ts'
import { ActiveFilters } from '../issue/view/filter/active-filters.tsx'
import { IssueView } from '../issue/view/issue-view.tsx'
import { ViewButtons } from '../issue/view/view-buttons.tsx'
import { hasFilters, type ViewSearch } from '../issue/view/view-search.ts'
import { AppShell } from '../shell/app-shell.tsx'
import type { Team } from '../team/workspace-queries.ts'
import { cyclesQuery } from './cycles-query.ts'
import { AddIssuesDialog } from './parts/add-issues-dialog.tsx'
import { CycleSummary } from './parts/cycle-summary.tsx'
import { PastCycles } from './parts/past-cycles.tsx'
import { StartCycle } from './parts/start-cycle.tsx'

type CycleScreenProps = {
  team: Team
  context: IssueContext
  search: ViewSearch
  onSearch: (search: ViewSearch) => void
}

export function CycleScreen({ team, context, search, onSearch }: CycleScreenProps) {
  const { data: issues } = useSuspenseQuery(issuesQuery(team.id))
  const { data: cycles } = useSuspenseQuery(cyclesQuery(team.id))
  const cycle = cycles.find(({ finishedAt }) => !finishedAt)
  const pastCycles = cycles.filter(({ finishedAt }) => finishedAt)
  const cycleIssues = issues.filter(({ cycleId }) => cycle && cycleId === cycle.id)
  const isBoard = search.layout === 'board' && cycleIssues.length > 0

  const [start, setStart] = useState<IssueStart>()
  const [isAdding, setIsAdding] = useState(false)
  const create = (status: IssueStatus = 'todo') =>
    setStart({ team, status, cycleId: cycle?.id ?? null })
  useCreateShortcut(create)

  return (
    <AppShell
      workspace={context.workspace}
      toolbar={
        cycleIssues.length > 0 &&
        hasFilters(search) && (
          <ActiveFilters context={context} search={search} onChange={onSearch} />
        )
      }
      header={
        <>
          <span className="truncate text-ink-soft @max-md:hidden">{team.name}</span>
          <span className="text-ink-muted @max-md:hidden">›</span>
          <h1 className="flex-1 whitespace-nowrap">{cycle ? `Cycle ${cycle.number}` : 'Cycles'}</h1>
          {cycleIssues.length > 0 && (
            <ViewButtons context={context} search={search} onChange={onSearch} />
          )}
          {cycle && (
            <Button look="bare" aria-label="Add issues" onClick={() => setIsAdding(true)}>
              <span>
                Add<span className="@max-md:hidden"> issues</span>
              </span>
            </Button>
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
    >
      <div className={isBoard ? 'flex h-full flex-col' : ''}>
        {cycle ? (
          <CycleSummary cycle={cycle} issues={cycleIssues} />
        ) : (
          <StartCycle teamId={team.id} number={(cycles[0]?.number ?? 0) + 1} />
        )}
        {cycle && cycleIssues.length === 0 && (
          <div className="border-t border-line px-5 py-10">
            <p className="mb-4 text-[15px] leading-6 font-normal text-ink-soft">
              Choose what the team will work on in this cycle.
            </p>
            <Button look="main" onClick={() => setIsAdding(true)}>
              Add issues
            </Button>
          </div>
        )}
        {cycleIssues.length > 0 && (
          <div className="min-h-0 flex-1 border-t border-line">
            <IssueView issues={cycleIssues} context={context} search={search} onCreate={create} />
          </div>
        )}
        {!isBoard && pastCycles.length > 0 && <PastCycles cycles={pastCycles} />}
      </div>
      {cycle && (
        <AddIssuesDialog
          cycle={cycle}
          issues={issues}
          context={context}
          isOpen={isAdding}
          onClose={() => setIsAdding(false)}
        />
      )}
      <NewIssueDialog context={context} start={start} onClose={() => setStart(undefined)} />
    </AppShell>
  )
}
