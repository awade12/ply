import { useSuspenseQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { rise } from '../../shared/motion/transitions.ts'
import { MovePrompt } from '../notification/move-prompt.tsx'
import { AppShell } from '../shell/app-shell.tsx'
import type { Workspace } from '../team/workspace-queries.ts'
import { MentionList } from './list/mention-list.tsx'
import { NotYetList } from './list/not-yet-list.tsx'
import { WaitingList } from './list/waiting-list.tsx'
import { MoveItem } from './move-item.tsx'
import { movesQuery } from './moves-query.ts'

const words = ['Nothing', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']

function describeCount(count: number) {
  const amount = words[count] ?? String(count)
  if (count === 0) return `${amount} needs you`
  return count === 1 ? `${amount} thing needs you` : `${amount} things need you`
}

function describeRest(count: number) {
  if (count === 0) return "You're not holding anyone up."
  return `Clear ${count === 1 ? 'it' : 'these'} and you're not holding anyone up.`
}

type YourMoveScreenProps = { workspace: Workspace; userId: string }

export function YourMoveScreen({ workspace, userId }: YourMoveScreenProps) {
  const { data: moves } = useSuspenseQuery(movesQuery(workspace.id))
  const context = { workspace, userId }
  return (
    <AppShell workspace={workspace} header={<span>Your move</span>}>
      <div className="mx-auto flex max-w-[1120px] items-start gap-14 px-5 pt-10 pb-16 @max-5xl:flex-col @max-5xl:gap-8">
        <section className="w-full min-w-0 flex-1">
          <motion.div variants={rise} initial="hidden" animate="shown">
            <h1 className="text-title font-semibold">{describeCount(moves.yours.length)}</h1>
            <p className="mt-1 mb-6 text-[15px] leading-6 font-normal text-ink-soft">
              {describeRest(moves.yours.length)}
            </p>
          </motion.div>
          <MentionList mentions={moves.mentions} workspace={workspace} />
          <ul>
            <AnimatePresence mode="popLayout">
              {moves.yours.map((move) => (
                <MoveItem key={move.issue.id} move={move} context={context} />
              ))}
            </AnimatePresence>
          </ul>
          {moves.notYet.length > 0 && <NotYetList moves={moves.notYet} context={context} />}
          <MovePrompt />
        </section>
        {moves.waiting.length > 0 && <WaitingList moves={moves.waiting} context={context} />}
      </div>
    </AppShell>
  )
}
