import type { ComponentProps, ReactNode } from 'react'

const rowLook = '-mx-2 flex h-8 items-center rounded-[7px] px-2 text-left'

function PanelLabel({ children }: { children: ReactNode }) {
  return <span className="w-20 shrink-0 font-normal text-ink-muted">{children}</span>
}

type PanelButtonProps = ComponentProps<'button'> & { label: string; mark: ReactNode }

export function PanelButton({ label, mark, children, ...props }: PanelButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={`${rowLook} transition-colors hover:bg-selected data-popup-open:bg-selected`}
    >
      <PanelLabel>{label}</PanelLabel>
      <span className="mr-2 grid size-5 shrink-0 place-items-center">{mark}</span>
      <span className="min-w-0 truncate">{children}</span>
    </button>
  )
}

export function PanelStack(props: ComponentProps<'button'> & { label: string }) {
  const { label, children, ...rest } = props
  return (
    <button
      type="button"
      {...rest}
      className="-mx-2 flex items-start rounded-[7px] px-2 text-left transition-colors hover:bg-selected data-popup-open:bg-selected"
    >
      <span className="flex h-8 items-center">
        <PanelLabel>{label}</PanelLabel>
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  )
}

export function PanelItem({ mark, children }: { mark: ReactNode; children: ReactNode }) {
  return (
    <span className="flex h-8 items-center">
      <span className="mr-2 grid size-5 shrink-0 place-items-center">{mark}</span>
      <span className="min-w-0 truncate">{children}</span>
    </span>
  )
}
