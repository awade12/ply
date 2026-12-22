import { Link } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'motion/react'
import { gentle } from '../../../shared/motion/transitions.ts'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { countDays, describeDays } from '../../issue/data/describe-holder.ts'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import type { Team } from '../../team/workspace-queries.ts'
import type { Recap } from '../data/recap-query.ts'

type LongestWaitsProps = { waits: Recap['waits']; team: Team; context: IssueContext }

export function LongestWaits({ waits, team, context }: LongestWaitsProps) {
  const { workspace, userId } = context
  const isStill = useReducedMotion()
  const most = countDays(waits[0]?.heldSince ?? '')
  return (
    <section>
      <h2 className="mb-3 text-[15px] leading-5 font-semibold">Waiting the longest</h2>
      {waits.length === 0 && (
        <p className="font-normal text-ink-muted">Nothing has waited longer than a day.</p>
      )}
      <ul className="-mx-2 flex flex-col gap-1">
        {waits.map(({ id, number, title, holderId, heldSince }, index) => {
          const days = countDays(heldSince ?? '')
          const width = `${(days / most) * 100}%`
          return (
            <li key={id}>
              <Link
                to="/$workspace/$team/$number"
                params={{ workspace: workspace.slug, team: team.code, number: String(number) }}
                className="block rounded-lg p-2 transition-colors hover:bg-selected"
              >
                <span className="flex items-center gap-2.5">
                  <Avatar person={workspace.people.find((person) => person.id === holderId)} />
                  <span className="min-w-0 flex-1 truncate">{title}</span>
                  <span className="shrink-0 font-normal text-ink-soft">{describeDays(days)}</span>
                </span>
                <motion.span
                  initial={{ width: isStill ? width : 0 }}
                  animate={{ width }}
                  transition={isStill ? { duration: 0 } : { ...gentle, delay: index * 0.04 }}
                  className={`mt-2.5 block h-1.5 rounded-r-full ${holderId === userId ? 'bg-accent' : 'bg-bar'}`}
                />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
