import type { ReactNode } from 'react'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { Issue } from '../data/issue-queries.ts'
import { useSelection } from './selection-context.tsx'

const shownOnPoint =
  'opacity-0 group-hover/issue:opacity-100 group-focus-visible/select:opacity-100'

export function SelectButton({ issue, children }: { issue: Issue; children?: ReactNode }) {
  const { isSelected, toggle } = useSelection()
  const isChosen = isSelected(issue.id)
  const markLook = isChosen
    ? 'opacity-0'
    : 'group-hover/issue:opacity-0 group-focus-visible/select:opacity-0'
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      aria-label={`Select ${issue.title}`}
      title="Select (X)"
      onMouseDown={(event) => event.shiftKey && event.preventDefault()}
      onClick={(event) => toggle(issue.id, event.shiftKey)}
      className="group/select relative -m-2 grid size-8 shrink-0 place-items-center rounded-[7px]"
    >
      {children && <span className={`transition-opacity ${markLook}`}>{children}</span>}
      <span
        className={`absolute grid size-3.5 place-items-center rounded-[4px] border transition-[opacity,background-color] ${isChosen ? 'border-ink bg-ink text-canvas' : `border-ink-muted ${shownOnPoint}`}`}
      >
        {isChosen && <Icon name="check" className="size-3.5!" />}
      </span>
    </button>
  )
}
