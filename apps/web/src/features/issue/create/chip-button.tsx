import type { ComponentProps } from 'react'

export function ChipButton(props: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className="flex h-7 max-w-full min-w-0 items-center gap-2 rounded-full border border-line-strong px-2.5 text-ink-soft transition-colors hover:bg-chip"
    />
  )
}
