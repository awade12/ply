import { PanelSection } from '../../../shared/panel/panel-section.tsx'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import type { Issue } from '../../issue/data/issue-queries.ts'

export function WhoHasWhat({ issues, context }: { issues: Issue[]; context: IssueContext }) {
  const { workspace, userId } = context
  const open = issues.filter(({ status }) => status !== 'done')
  const rows = [...workspace.people, undefined]
    .map((person) => ({
      person,
      count: open.filter(({ holderId }) => holderId === (person?.id ?? null)).length,
    }))
    .filter(({ count }) => count > 0)

  return (
    <PanelSection title="Whose move">
      {rows.length === 0 && <p className="font-normal text-ink-soft">Nothing is open.</p>}
      <ul className="flex flex-col gap-3">
        {rows.map(({ person, count }) => {
          const isYou = person?.id === userId
          return (
            <li
              key={person?.id ?? 'nobody'}
              className={`flex items-center gap-2.5 ${isYou ? 'text-accent' : ''}`}
            >
              <Avatar person={person} />
              <span className={`min-w-0 flex-1 truncate ${person ? '' : 'text-ink-muted'}`}>
                {isYou ? 'Your move' : (person?.name ?? 'No one yet')}
              </span>
              {count}
            </li>
          )
        })}
      </ul>
    </PanelSection>
  )
}
