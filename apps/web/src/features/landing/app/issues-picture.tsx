import { statusLabels } from '@tracker/client'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { PriorityMark } from '../../issue/marks/priority-mark.tsx'
import { StatusMark } from '../../issue/marks/status-mark.tsx'
import { AppWindow } from './app-window.tsx'
import { issues, moodColors, type SampleIssue } from './sample.ts'

const groups = [
  { status: 'todo', count: 4 },
  { status: 'in-progress', count: 4 },
  { status: 'in-review', count: 3 },
  { status: 'done', count: 14 },
] as const

function IssueLine({ issue }: { issue: SampleIssue }) {
  return (
    <div className="flex h-10 items-center gap-2.5 pr-3 pl-5 text-xs text-ink-soft">
      <PriorityMark priority={issue.priority} />
      <span className="hidden w-15 text-ui font-normal text-ink-muted @xl:block">{issue.key}</span>
      <StatusMark status={issue.status} />
      <span className="min-w-0 flex-1 truncate text-ui text-ink">
        {issue.title}
        {issue.note && (
          <span className="ml-2.5 font-normal text-ink-muted max-sm:hidden">{issue.note}</span>
        )}
      </span>
      <span className={`hidden @3xl:block ${issue.isLate ? 'text-urgent' : ''}`}>{issue.due}</span>
      <span className="hidden w-26 items-center gap-2 pl-2.5 @3xl:flex">
        {issue.project && (
          <>
            <span className={`size-2.5 rounded-[3px] ${issue.project.color}`} />
            {issue.project.name}
          </>
        )}
      </span>
      <span
        className={`flex items-center gap-2.5 @xl:w-37 ${issue.mood ? moodColors[issue.mood] : ''}`}
      >
        <Avatar person={issue.holder} />
        <span className="hidden @xl:block">{issue.move}</span>
      </span>
    </div>
  )
}

export function IssuesPicture() {
  return (
    <AppWindow page="Issues" otherView="board">
      {groups.map(({ status, count }) => (
        <div key={status}>
          <p className="flex h-9 items-center gap-2.5 bg-raised pr-4.5 pl-5">
            <StatusMark status={status} />
            {statusLabels[status]}
            <span className="font-normal text-ink-muted">{count}</span>
            {status !== 'done' && <Icon name="plus" className="ml-auto text-ink-muted" />}
          </p>
          {issues
            .filter((issue) => issue.status === status)
            .map((issue) => (
              <IssueLine key={issue.key} issue={issue} />
            ))}
        </div>
      ))}
    </AppWindow>
  )
}
