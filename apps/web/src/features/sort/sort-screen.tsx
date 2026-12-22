import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Button } from '../../shared/ui/button.tsx'
import { useOpenCycle } from '../cycle/cycles-query.ts'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { AppShell } from '../shell/app-shell.tsx'
import type { Team } from '../team/workspace-queries.ts'
import { AllSorted } from './all-sorted.tsx'
import { useSortKeys } from './data/use-sort-keys.ts'
import { useSorting } from './data/use-sorting.ts'
import { IssueToSort } from './issue-to-sort.tsx'

export function SortScreen({ team, context }: { team: Team; context: IssueContext }) {
  const sorting = useSorting(team.id)
  const { current, next, sorted, left, error } = sorting
  const hasCycle = Boolean(useOpenCycle(team.id))
  const isStill = useReducedMotion()

  useSortKeys((key) => {
    if (key === 's' && next) sorting.skip()
    else if (key === 'z' && sorting.canUndo) sorting.undo()
    else return false
    return true
  })

  return (
    <AppShell
      workspace={context.workspace}
      isSeamless
      header={
        <>
          <span className="truncate text-ink-soft">{team.name}</span>
          <span className="text-ink-muted">›</span>
          <span className="flex-1">Sort</span>
          <span className="mr-2 shrink-0 font-normal text-ink-soft">
            {sorted.length > 0 && `${sorted.length} sorted`}
            {sorted.length > 0 && left > 0 && ', '}
            {left > 0 && `${left} left`}
          </span>
        </>
      }
    >
      <div className="mx-auto flex h-full max-w-[680px] flex-col px-5 pt-6 pb-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current?.id ?? 'sorted'}
            initial={{ opacity: 0, y: isStill ? 0 : 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: isStill ? 0 : -10 }}
            transition={{ duration: isStill ? 0 : 0.13 }}
            className="flex min-h-0 flex-col @max-3xl:flex-1"
          >
            {current ? (
              <IssueToSort
                issue={current}
                team={team}
                context={context}
                hasCycle={hasCycle}
                onAnswer={(choice) => sorting.answer(current, choice)}
              />
            ) : (
              <AllSorted team={team} context={context} sorted={sorted} hasCycle={hasCycle} />
            )}
          </motion.div>
        </AnimatePresence>
        <div className="mt-4 -mr-3 flex min-h-8 shrink-0 items-center gap-1 font-normal text-ink-muted">
          <p className="min-w-0 flex-1 truncate" role={error ? 'alert' : undefined}>
            {error ? (
              <span className="text-danger">{error.message}</span>
            ) : (
              next && `Next: ${next.title}`
            )}
          </p>
          {next && (
            <Button look="bare" title="Skip (S)" onClick={sorting.skip}>
              Skip
            </Button>
          )}
          {sorted.length > 0 && (
            <Button
              look="bare"
              title="Undo last (Z)"
              disabled={!sorting.canUndo}
              onClick={sorting.undo}
            >
              Undo last
            </Button>
          )}
        </div>
        {current && !sorting.hasSuggestions && (
          <p className="mt-2 shrink-0 font-normal text-ink-muted @max-3xl:hidden">
            Want help? Ask your connected Claude to suggest answers for Sort in {team.name}.
          </p>
        )}
      </div>
    </AppShell>
  )
}
