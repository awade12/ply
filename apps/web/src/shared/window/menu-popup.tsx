import { Menu } from '@base-ui/react/menu'
import type { ComponentProps, ReactNode, RefObject } from 'react'

export const menuRow =
  'flex h-8 cursor-pointer items-center gap-2.5 rounded-[7px] px-2 text-ink-soft outline-none data-highlighted:bg-chip data-popup-open:bg-chip'

export type MenuPopupProps = {
  anchor?: ComponentProps<typeof Menu.Positioner>['anchor']
  align?: 'start' | 'end'
  nextField?: RefObject<HTMLElement | null>
  children: ReactNode
}

export function MenuPopup({ anchor, align = 'start', nextField, children }: MenuPopupProps) {
  return (
    <Menu.Portal>
      <Menu.Positioner
        anchor={anchor}
        sideOffset={6}
        align={align}
        collisionPadding={12}
        className="z-30"
      >
        <Menu.Popup
          finalFocus={nextField}
          className="max-h-80 min-w-44 overflow-y-auto origin-[var(--transform-origin)] rounded-[10px] border border-line-strong bg-popup p-1 shadow-2xl shadow-black/60 outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
        >
          {children}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  )
}
