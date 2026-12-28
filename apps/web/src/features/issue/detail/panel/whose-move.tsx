import { AnimatePresence, motion } from 'motion/react'
import { PanelSection } from '../../../../shared/panel/panel-section.tsx'
import { Avatar } from '../../../../shared/ui/avatar.tsx'
import { Button } from '../../../../shared/ui/button.tsx'
import { listHolders } from '../../../person/describe-person.ts'
import { countDays, describeDays, describeHolder } from '../../data/describe-holder.ts'
import { findTeamOf, type IssueContext } from '../../data/issue-context.ts'
import type { Issue } from '../../data/issue-queries.ts'
import { useChangeIssue } from '../../data/use-change-issue.ts'
import { PassPopover } from '../../pass/pass-popover.tsx'
import { isWaiting } from '../../wait/use-waits.ts'
import { WaitLines } from '../../wait/wait-lines.tsx'

const describeHeld = (days: number) => (days < 1 ? 'Since today' : `For ${describeDays(days)}`)

type WhoseMoveProps = { issue: Issue; waiters: Issue[]; context: IssueContext }

export function WhoseMove({ issue, waiters, context }: WhoseMoveProps) {
  const { userId } = context
  const { people } = context.workspace
  const { stuckAfterDays } = findTeamOf(context, issue)
  const change = useChangeIssue()
  const holder = people.find(({ id }) => id === issue.holderId)
  const isYours = holder?.id === userId
  const canStart = !isWaiting(issue)
  const { tone } = describeHolder(issue, { holder, userId, stuckAfterDays })
  return (
    <PanelSection title="Whose move">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={issue.holderId}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
        >
          <div className="flex items-center gap-3">
            <Avatar person={holder} size="large" />
            <div className="min-w-0">
              <p className="truncate text-[15px] leading-5">
                {isYours ? (canStart ? 'Your move' : 'Yours next') : (holder?.name ?? 'No one yet')}
              </p>
              {holder && issue.heldSince && (
                <p className={`font-normal ${tone}`}>
                  {canStart ? describeHeld(countDays(issue.heldSince)) : 'Not yet'}
                </p>
              )}
            </div>
          </div>
          {issue.nextStep && (
            <p className="mt-3 font-normal wrap-anywhere text-ink-soft">{issue.nextStep}</p>
          )}
        </motion.div>
      </AnimatePresence>
      <WaitLines issue={issue} waiters={waiters} context={context} />
      <div className="mt-4 flex max-w-72 gap-2 *:flex-1">
        {!isYours && (
          <Button
            look="main"
            onClick={() => change.mutate({ issueId: issue.id, change: { holderId: userId } })}
          >
            Take it
          </Button>
        )}
        <PassPopover
          people={listHolders(people, [issue.teamId]).filter(
            ({ id }) => id !== userId && id !== issue.holderId,
          )}
          onPass={(pass) => change.mutate({ issueId: issue.id, change: pass })}
        />
      </div>
    </PanelSection>
  )
}
