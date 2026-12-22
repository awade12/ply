import { type ReactElement, type RefObject, useRef } from 'react'
import { PopoverWindow } from '../../../shared/window/popover-window.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { LabelPicker } from './label-picker.tsx'

type LabelMenuProps = {
  workspace: Workspace
  value: string[]
  trigger: ReactElement
  nextField?: RefObject<HTMLElement | null>
  onChange: (labelIds: string[]) => void
}

export function LabelMenu({ workspace, value, trigger, nextField, onChange }: LabelMenuProps) {
  const searchField = useRef<HTMLInputElement>(null)
  return (
    <PopoverWindow
      label="Labels"
      trigger={trigger}
      firstField={searchField}
      nextField={nextField}
      className="w-59"
    >
      {() => (
        <LabelPicker
          workspace={workspace}
          value={value}
          searchField={searchField}
          onChange={onChange}
        />
      )}
    </PopoverWindow>
  )
}
