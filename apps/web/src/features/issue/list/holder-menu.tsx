import { AnimatePresence, motion } from 'motion/react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { ChoiceMenu } from '../../../shared/ui/choice-menu.tsx'
import { chooseHolder } from '../../person/holder-choices.tsx'
import { describeHolder } from '../data/describe-holder.ts'
import { findTeamOf, type IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'

type HolderMenuProps = {
  issue: Issue
  context: IssueContext
  onPass: (holderId: string | null) => void
}

export function HolderMenu({ issue, context, onPass }: HolderMenuProps) {
  const { userId } = context
  const { people } = context.workspace
  const holder = people.find(({ id }) => id === issue.holderId)
  const { text, tone } = describeHolder(issue, {
    holder,
    userId,
    stuckAfterDays: findTeamOf(context, issue).stuckAfterDays,
  })
  return (
    <ChoiceMenu
      selected={issue.holderId}
      choices={chooseHolder(people, userId, issue.teamId)}
      onChoose={onPass}
      trigger={
        <button
          type="button"
          aria-label={`Pass this issue, now with ${text}`}
          className="flex h-7 @max-2xl:order-1 w-38 shrink-0 items-center gap-2.5 rounded-full px-1 text-xs transition-colors hover:bg-chip"
        >
          <Avatar person={holder} />
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={text}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 6 }}
              transition={{ duration: 0.12 }}
              className={`truncate ${tone}`}
            >
              {text}
            </motion.span>
          </AnimatePresence>
        </button>
      }
    />
  )
}
