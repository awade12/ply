import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  countSorted,
  findBusiest,
  type IssueContext,
  type SortedIssue,
  type Team,
} from '@tracker/client'
import { motion } from 'motion/react'
import { cascade, rise } from '../../shared/motion/transitions.ts'
import { unsortedCountsQuery } from './data/sort-queries.ts'

type AllSortedProps = {
  team: Team
  context: IssueContext
  sorted: SortedIssue[]
  hasCycle: boolean
}

export function AllSorted({ team, context, sorted, hasCycle }: AllSortedProps) {
  const { workspace, userId } = context
  const { data: counts = [] } = useQuery(unsortedCountsQuery(workspace.id))
  const busiest = findBusiest(counts, team.id)
  const nextTeam = workspace.teams.find(({ id }) => id === busiest?.teamId)
  const lines = countSorted(sorted, userId, hasCycle)

  return (
    <motion.div variants={cascade} initial="hidden" animate="shown">
      <motion.svg variants={rise} viewBox="0 0 40 40" aria-hidden="true" className="size-10">
        <circle cx="20" cy="20" r="20" className="fill-accent" />
        <motion.path
          d="M12.5 20.5L17.5 25.5L27.5 15"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className="fill-none stroke-accent-ink"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.svg>
      <motion.h1 variants={rise} className="mt-5 text-title font-semibold">
        {team.name} is sorted
      </motion.h1>
      <motion.p variants={rise} className="mt-1.5 text-[15px] leading-6 font-normal text-ink-soft">
        Every open issue has a place. New ones that nobody has will show up here.
      </motion.p>
      {lines.length > 0 && (
        <motion.ul variants={rise} className="mt-7 text-sm">
          {lines.map((line) => (
            <li key={line.label} className="flex min-h-10 items-center">
              <span className="w-12 shrink-0 font-semibold">{line.count}</span>
              <span className="w-42 shrink-0">{line.label}</span>
              <span className="font-normal text-ink-muted">{line.note}</span>
            </li>
          ))}
        </motion.ul>
      )}
      <motion.div variants={rise} className="mt-8 flex flex-wrap items-center gap-2">
        <Link
          to="/$workspace/your-move"
          params={{ workspace: workspace.slug }}
          className="flex h-9 items-center rounded-[9px] bg-accent px-3.5 font-semibold text-accent-ink transition hover:brightness-105"
        >
          See your moves
        </Link>
        {nextTeam && (
          <Link
            to="/$workspace/$team/sort"
            params={{ workspace: workspace.slug, team: nextTeam.code }}
            className="flex h-9 items-center rounded-[9px] px-3.5 text-ink-soft transition-colors hover:bg-selected hover:text-ink"
          >
            Sort {nextTeam.name}, {busiest?.count} left
          </Link>
        )}
      </motion.div>
    </motion.div>
  )
}
