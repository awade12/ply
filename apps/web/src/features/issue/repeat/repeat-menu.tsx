import type { Repeat } from '@tracker/contract'
import { type ReactElement, useRef } from 'react'
import { PopoverWindow } from '../../../shared/window/popover-window.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { RepeatEditor } from './repeat-editor.tsx'

type RepeatMenuProps = {
  issue: Issue
  context: IssueContext
  trigger: ReactElement
  onChange: (repeat: Repeat | null) => void
}

export function RepeatMenu({ issue, context, trigger, onChange }: RepeatMenuProps) {
  const start = useRef<HTMLDivElement>(null)
  return (
    <PopoverWindow label="Repeat" trigger={trigger} firstField={start} className="w-67">
      {(close) => (
        <RepeatEditor
          issue={issue}
          context={context}
          start={start}
          onChange={onChange}
          onStop={() => {
            close()
            onChange(null)
          }}
        />
      )}
    </PopoverWindow>
  )
}
