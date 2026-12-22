import { Popover } from '@base-ui/react/popover'
import { type ReactElement, type ReactNode, type RefObject, useState } from 'react'

type PopoverWindowProps = {
  label: string
  trigger: ReactElement
  firstField: RefObject<HTMLElement | null>
  nextField?: RefObject<HTMLElement | null>
  className: string
  children: (close: () => void) => ReactNode
}

export function PopoverWindow(props: PopoverWindowProps) {
  const { label, trigger, firstField, nextField, className, children } = props
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Popover.Root open={isOpen} onOpenChange={(open) => setIsOpen(open)}>
      <Popover.Trigger render={trigger} />
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="start" collisionPadding={12} className="z-30">
          <Popover.Popup
            aria-label={label}
            initialFocus={firstField}
            finalFocus={nextField}
            className={`max-w-[calc(100vw-24px)] origin-[var(--transform-origin)] rounded-[10px] border border-line-strong bg-popup p-1 shadow-2xl shadow-black/60 outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 ${className}`}
          >
            {children(() => setIsOpen(false))}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
