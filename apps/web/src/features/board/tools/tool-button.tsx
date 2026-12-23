import type { ComponentProps } from 'react'
import { toolIcons } from './tools.ts'

type ToolButtonProps = Omit<ComponentProps<'button'>, 'children' | 'type'> & {
  icon: keyof typeof toolIcons
  name: string
  shortcut?: string
}

export function ToolButton({ icon, name, shortcut, className = '', ...rest }: ToolButtonProps) {
  return (
    <button
      type="button"
      aria-label={name}
      title={shortcut ? `${name} (${shortcut})` : name}
      className={`grid size-10 shrink-0 place-items-center rounded-[11px] text-ink-soft transition-colors hover:text-ink aria-pressed:bg-ink/12 aria-pressed:text-ink @max-xl:size-12 ${className}`}
      {...rest}
    >
      <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="size-4.5">
        <path
          d={toolIcons[icon]}
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}
