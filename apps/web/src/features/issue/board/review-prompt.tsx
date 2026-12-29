import { AnimatePresence, motion } from 'motion/react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { listHolders, shortenName } from '../../person/describe-person.ts'
import { findTeamOf, type IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { useChangeIssue } from '../data/use-change-issue.ts'

type ReviewPromptProps = { issue?: Issue; context: IssueContext; onClose: () => void }

export function ReviewPrompt({ issue, context, onClose }: ReviewPromptProps) {
  const change = useChangeIssue()
  const others = issue
    ? listHolders(context.workspace.people, [issue.teamId]).filter(
        ({ id }) => id !== issue.holderId,
      )
    : []

  function pass(issueId: string, holderId: string) {
    change.mutate({ issueId, change: { holderId, nextStep: 'Please review this' } })
    onClose()
  }

  return (
    <AnimatePresence>
      {issue && others.length > 0 && (
        <motion.section
          key={issue.id}
          aria-label="Choose a reviewer"
          initial={{ opacity: 0, y: 24, x: '-50%' }}
          animate={{ opacity: 1, y: 0, x: '-50%' }}
          exit={{ opacity: 0, y: 24, x: '-50%' }}
          className="fixed bottom-6 left-1/2 z-20 flex max-w-[calc(100vw-32px)] flex-wrap items-center gap-2 rounded-[14px] border border-line-strong bg-popup p-3 pl-4 shadow-2xl shadow-black/70"
        >
          <p className="mr-2">
            Who checks {findTeamOf(context, issue).code}-{issue.number}?
          </p>
          {others.map((person) => (
            <Button
              key={person.id}
              className="max-w-full"
              onClick={() => pass(issue.id, person.id)}
            >
              <Avatar person={person} />
              <span className="truncate">
                {person.id === context.userId ? 'You' : shortenName(person)}
              </span>
            </Button>
          ))}
          <Button look="bare" onClick={onClose}>
            Not now
          </Button>
        </motion.section>
      )}
    </AnimatePresence>
  )
}
