import { Link } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'motion/react'
import { gentle } from '../../../shared/motion/transitions.ts'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { nobody } from '../../issue/view/view-search.ts'
import { shortenName } from '../../person/describe-person.ts'
import type { Team } from '../../team/workspace-queries.ts'
import type { Recap } from '../data/recap-query.ts'

type WhoHasMovesProps = {
  recap: Pick<Recap, 'moves' | 'openWithNobody'>
  team: Team
  context: IssueContext
}

export function WhoHasMoves({ recap, team, context }: WhoHasMovesProps) {
  const { workspace, userId } = context
  const { moves, openWithNobody } = recap
  const isStill = useReducedMotion()
  const most = Math.max(...moves.map(({ count }) => count))
  const place = { workspace: workspace.slug, team: team.code }

  return (
    <section>
      <h2 className="mb-3 text-[15px] leading-5 font-semibold">Who has the move now</h2>
      <ul className="-mx-2">
        {moves.map(({ holderId, count }, index) => {
          const person = workspace.people.find(({ id }) => id === holderId)
          const isYou = holderId === userId
          const width = `${(count / most) * 100}%`
          return (
            <li key={holderId}>
              <Link
                to="/$workspace/$team"
                params={place}
                search={{ holder: holderId ?? undefined, scope: 'all' }}
                className="flex h-10 items-center rounded-lg px-2 transition-colors hover:bg-selected"
              >
                <Avatar person={person} />
                <span className="w-24 shrink-0 truncate pr-3 pl-2.5">
                  {isYou ? 'You' : person ? shortenName(person) : 'Someone'}
                </span>
                <span className="flex min-w-0 flex-1 items-center pr-8">
                  <motion.span
                    initial={{ width: isStill ? width : 0 }}
                    animate={{ width }}
                    transition={isStill ? { duration: 0 } : { ...gentle, delay: index * 0.04 }}
                    className={`h-5 shrink-0 rounded-r ${isYou ? 'bg-accent' : 'bg-bar'}`}
                  />
                  <span className="pl-2.5">{count}</span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      {openWithNobody > 0 && (
        <Link
          to="/$workspace/$team"
          params={place}
          search={{ holder: nobody, scope: 'all' }}
          className="mt-2 inline-block font-normal text-ink-muted transition-colors hover:text-ink"
        >
          {openWithNobody === 1
            ? '1 open issue has nobody yet'
            : `${openWithNobody} open issues have nobody yet`}
        </Link>
      )}
    </section>
  )
}
