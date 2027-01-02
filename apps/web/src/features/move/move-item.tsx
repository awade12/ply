import { useNavigate } from '@tanstack/react-router'
import {
  chooseAction,
  countDays,
  describeDays,
  describePasser,
  type IssueContext,
  listHolders,
  type Move,
} from '@tracker/client'
import { stripMarkdown } from '@tracker/contract'
import { motion } from 'motion/react'
import type { Ref } from 'react'
import { Avatar } from '../../shared/ui/avatar.tsx'
import { Button } from '../../shared/ui/button.tsx'
import { useChangeIssue } from '../issue/data/use-change-issue.ts'
import { DueText } from '../issue/due/due-text.tsx'
import { PriorityMark } from '../issue/marks/priority-mark.tsx'
import { PassPopover } from '../issue/pass/pass-popover.tsx'

type MoveItemProps = { ref?: Ref<HTMLLIElement>; move: Move; context: IssueContext }

export function MoveItem({ ref, move: { issue, teamCode }, context }: MoveItemProps) {
  const { workspace, userId } = context
  const navigate = useNavigate()
  const change = useChangeIssue()
  const passer = workspace.people.find(({ id }) => id === issue.passerId)
  const action = chooseAction(issue)

  async function act() {
    if (action === 'Start') {
      await change.mutateAsync({ issueId: issue.id, change: { status: 'in-progress' } })
    }
    await navigate({
      to: '/$workspace/$team/$number',
      params: { workspace: workspace.slug, team: teamCode, number: String(issue.number) },
    })
  }

  return (
    <motion.li
      ref={ref}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className="flex gap-4 border-t border-line py-5"
    >
      <Avatar person={passer ?? workspace.people.find(({ id }) => id === userId)} size="large" />
      <div className="min-w-0 flex-1">
        <p className="flex justify-between gap-4 text-ink-soft">
          <span className="min-w-0 truncate">{describePasser(passer, userId)}</span>
          <span className="shrink-0">
            {issue.heldSince && describeDays(countDays(issue.heldSince))}
          </span>
        </p>
        <h2 className="mt-1 flex items-center gap-2.5 text-base leading-6 font-semibold">
          <span className="min-w-0 wrap-anywhere">{issue.title}</span>
          {issue.priority === 'urgent' && <PriorityMark priority="urgent" />}
        </h2>
        {(issue.nextStep || issue.description) && (
          <p className="mt-0.5 line-clamp-3 text-sm leading-[22px] font-normal wrap-anywhere text-ink-soft">
            {issue.nextStep || stripMarkdown(issue.description)}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button look="main" onClick={act} disabled={change.isPending}>
            {action}
          </Button>
          <PassPopover
            people={listHolders(workspace.people, [issue.teamId]).filter(({ id }) => id !== userId)}
            onPass={(pass) => change.mutate({ issueId: issue.id, change: pass })}
          />
          <span className="ml-2 font-normal text-ink-muted">
            {teamCode}-{issue.number}
          </span>
          <DueText issue={issue} />
        </div>
      </div>
    </motion.li>
  )
}
