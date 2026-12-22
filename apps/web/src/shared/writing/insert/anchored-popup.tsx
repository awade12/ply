import { Popover } from '@base-ui/react/popover'
import type { Editor } from '@tiptap/core'
import type { ReactNode, RefObject } from 'react'

type AnchoredPopupProps = {
  editor: Editor
  position: number
  label: string
  firstField: RefObject<HTMLElement | null>
  onClose: () => void
  className: string
  children: ReactNode
}

export function AnchoredPopup(props: AnchoredPopupProps) {
  const { editor, position, label, firstField, onClose, className, children } = props
  const anchor = {
    contextElement: editor.view.dom,
    getBoundingClientRect() {
      const place = Math.min(position, editor.state.doc.content.size)
      const { left, top, bottom } = editor.view.coordsAtPos(place)
      return new DOMRect(left, top, 0, bottom - top)
    },
  }
  return (
    <Popover.Root open onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Popover.Portal>
        <Popover.Positioner
          anchor={anchor}
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={16}
          className="z-30"
        >
          <Popover.Popup
            aria-label={label}
            initialFocus={firstField}
            finalFocus={false}
            className={`max-w-[calc(100vw-2rem)] origin-[var(--transform-origin)] rounded-[11px] border border-line-strong bg-popup shadow-2xl shadow-black/60 outline-none transition-[scale,opacity] duration-150 data-starting-style:scale-98 data-starting-style:opacity-0 ${className}`}
          >
            {children}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
