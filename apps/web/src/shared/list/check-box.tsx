import type { ReactNode } from 'react'
import { Icon } from '../ui/icon.tsx'

type CheckBoxProps = {
  isChecked: boolean
  onChange: (isChecked: boolean) => void
  className?: string
  children: ReactNode
}

export function CheckBox({ isChecked, onChange, className = '', children }: CheckBoxProps) {
  return (
    <label className={`flex cursor-pointer items-center gap-3 ${className}`}>
      <input
        type="checkbox"
        checked={isChecked}
        onChange={({ target }) => onChange(target.checked)}
        className="peer sr-only"
      />
      <span className="grid size-4 shrink-0 place-items-center rounded-[5px] border border-ink-muted text-panel peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
        {isChecked && <Icon name="check" className="size-3.5!" />}
      </span>
      {children}
    </label>
  )
}
