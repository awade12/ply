import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { StatusMark } from '../../issue/marks/status-mark.tsx'
import type { Team } from '../../team/workspace-queries.ts'
import type { Recap } from '../data/recap-query.ts'

const firstShown = 12

type DoneListProps = { done: Recap['done']; team: Team; context: IssueContext }

export function DoneList({ done, team, context }: DoneListProps) {
  const { workspace } = context
  const [isLong, setIsLong] = useState(false)
  const shown = isLong ? done : done.slice(0, firstShown)
  if (done.length === 0) return null
  return (
    <section>
      <h2 className="mb-2 text-[15px] leading-5 font-semibold">What got done</h2>
      <ul className="-mx-2 grid gap-x-14 @3xl:grid-cols-2">
        {shown.map(({ id, number, title, holderId }) => (
          <li key={id} className="min-w-0">
            <Link
              to="/$workspace/$team/$number"
              params={{ workspace: workspace.slug, team: team.code, number: String(number) }}
              className="flex h-9 items-center gap-3 rounded-lg px-2 transition-colors hover:bg-selected"
            >
              <StatusMark status="done" />
              <span className="w-18 shrink-0 font-normal text-ink-muted">
                {team.code}-{number}
              </span>
              <span className="min-w-0 flex-1 truncate">{title}</span>
              {holderId && (
                <Avatar person={workspace.people.find((person) => person.id === holderId)} />
              )}
            </Link>
          </li>
        ))}
      </ul>
      {done.length > firstShown && (
        <Button look="bare" className="mt-1 -ml-3" onClick={() => setIsLong(!isLong)}>
          {isLong ? 'Show less' : `Show ${done.length - firstShown} more`}
        </Button>
      )}
    </section>
  )
}
