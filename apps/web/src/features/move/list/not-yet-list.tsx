import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { describeBlockers } from '../../issue/wait/use-waits.ts'
import type { Move } from '../moves-query.ts'

export function NotYetList({ moves, context }: { moves: Move[]; context: IssueContext }) {
  return (
    <section className="pt-8">
      <h2 className="text-ink-muted">Yours next</h2>
      <ul className="mt-3 flex flex-col gap-4">
        <AnimatePresence mode="popLayout">
          {moves.map(({ issue, teamCode }) => (
            <motion.li key={issue.id} layout exit={{ opacity: 0 }}>
              <Link
                to="/$workspace/$team/$number"
                params={{
                  workspace: context.workspace.slug,
                  team: teamCode,
                  number: String(issue.number),
                }}
                className="wrap-anywhere"
              >
                {issue.title}
              </Link>
              <p className="font-normal wrap-anywhere text-ink-muted">
                Can start after {describeBlockers(issue)}
              </p>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}
