import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { describeHolder } from '../../issue/data/describe-holder.ts'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { useChangeIssue } from '../../issue/data/use-change-issue.ts'
import type { Move } from '../moves-query.ts'

export function WaitingList({ moves, context }: { moves: Move[]; context: IssueContext }) {
  return (
    <aside className="w-full rounded-[10px] border border-line bg-raised p-5 @5xl:w-[300px]">
      <h2 className="text-ink-muted">You're waiting on</h2>
      <ul className="mt-3 flex flex-col gap-4">
        <AnimatePresence>
          {moves.map((move) => (
            <WaitingItem key={move.issue.id} move={move} context={context} />
          ))}
        </AnimatePresence>
      </ul>
    </aside>
  )
}

function WaitingItem({ move, context }: { move: Move; context: IssueContext }) {
  const { issue, teamCode, stuckAfterDays } = move
  const { workspace, userId } = context
  const change = useChangeIssue()
  const holder = workspace.people.find(({ id }) => id === issue.holderId)
  const { text, tone } = describeHolder(issue, { holder, userId, stuckAfterDays })
  return (
    <motion.li layout exit={{ opacity: 0 }} className="flex gap-3">
      <Avatar person={holder} />
      <div className="min-w-0 flex-1">
        <Link
          to="/$workspace/$team/$number"
          params={{ workspace: workspace.slug, team: teamCode, number: String(issue.number) }}
          className="wrap-anywhere"
        >
          {issue.title}
        </Link>
        <p className={`text-xs leading-5 ${tone}`}>{text}</p>
        <Button
          className="mt-2"
          onClick={() => change.mutate({ issueId: issue.id, change: { holderId: userId } })}
        >
          Take it back
        </Button>
      </div>
    </motion.li>
  )
}
