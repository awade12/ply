import type { ChangeIssuesInput } from '@tracker/contract'
import { AnimatePresence, motion } from 'motion/react'
import { gentle } from '../../../shared/motion/transitions.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { listHolders } from '../../person/describe-person.ts'
import type { IssueContext } from '../data/issue-context.ts'
import { useChangeIssues } from '../data/use-change-issue.ts'
import { LabelMenu } from '../label/label-menu.tsx'
import { PassPopover } from '../pass/pass-popover.tsx'
import { MoveMenu } from './move-menu.tsx'
import { useSelection } from './selection-context.tsx'

export function SelectionBar({ context }: { context: IssueContext }) {
  const { workspace, userId } = context
  const { selected, clear } = useSelection()
  const update = useChangeIssues()
  const people = listHolders(
    workspace.people,
    selected.map(({ teamId }) => teamId),
  ).toSorted((one, other) => Number(one.id === userId) - Number(other.id === userId))
  const shared = workspace.labels
    .map(({ id }) => id)
    .filter((id) => selected.every(({ labelIds }) => labelIds.includes(id)))

  const change = (next: ChangeIssuesInput['change']) =>
    update.mutate({ issueIds: selected.map(({ id }) => id), change: next })

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-6 z-20 flex justify-center">
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.section
            aria-label="Selected issues"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={gentle}
            className="pointer-events-auto rounded-[12px] border border-line-strong bg-popup p-1.5 shadow-2xl shadow-black/60"
          >
            {update.error && (
              <p role="alert" className="max-w-80 px-2.5 pt-1 pb-1.5 text-danger">
                {update.error.message}
              </p>
            )}
            <div className="flex items-center">
              <p role="status" className="pr-3 pl-2.5 whitespace-nowrap tabular-nums">
                {selected.length} selected
              </p>
              <MoveMenu issues={selected} context={context} onChange={change} />
              <LabelMenu
                workspace={workspace}
                value={shared}
                trigger={<Button look="bare">Label</Button>}
                onChange={(labelIds) =>
                  change({
                    addLabelIds: labelIds.filter((id) => !shared.includes(id)),
                    removeLabelIds: shared.filter((id) => !labelIds.includes(id)),
                  })
                }
              />
              <PassPopover
                people={people}
                onPass={change}
                trigger={<Button look="bare">Pass</Button>}
              />
              <Button
                look="bare"
                size="icon"
                aria-label="Stop selecting"
                title="Stop selecting (Esc)"
                onClick={clear}
                className="ml-1"
              >
                <Icon name="close" />
              </Button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  )
}
