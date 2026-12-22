// A menu that opens from text inside a window sits outside it on the page.
// Closing that menu, or choosing from it, must not close the window too.
import { Dialog } from '@base-ui/react/dialog'
import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode, RefObject } from 'react'
import { Button } from '../ui/button.tsx'
import { Icon } from '../ui/icon.tsx'

type DialogWindowProps = {
  title: string
  place?: string
  isOpen: boolean
  onClose: () => void
  firstField?: RefObject<HTMLElement | null>
  children: ReactNode
}

const belongsToMenu = ({ defaultPrevented, target }: Event) =>
  defaultPrevented || (target instanceof Element && target.closest('[data-text-menu]') !== null)

export function DialogWindow(props: DialogWindowProps) {
  const { title, place, isOpen, onClose, firstField, children } = props
  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open, { event }) => {
        if (!open && !belongsToMenu(event)) onClose()
      }}
    >
      <AnimatePresence>
        {isOpen && (
          <Dialog.Portal keepMounted>
            <Dialog.Backdrop
              render={
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />
              }
              className="fixed inset-0 z-30 bg-black/60"
            />
            <div className="pointer-events-none fixed inset-0 z-30 flex justify-center px-4 pt-[14vh] pb-4">
              <Dialog.Popup
                initialFocus={firstField}
                render={
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: 16 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: 8 }}
                  />
                }
                className="pointer-events-auto h-fit max-h-full w-full max-w-[700px] overflow-y-auto rounded-[14px] border border-line-strong bg-popup shadow-2xl shadow-black/70 outline-none"
              >
                <div className="flex h-13 items-center gap-2.5 pr-3 pl-6">
                  {place && (
                    <>
                      <span className="truncate text-ink-soft">{place}</span>
                      <span className="text-ink-muted">›</span>
                    </>
                  )}
                  <Dialog.Title className="flex-1 truncate">{title}</Dialog.Title>
                  <Dialog.Close render={<Button look="bare" size="icon" aria-label="Close" />}>
                    <Icon name="close" />
                  </Dialog.Close>
                </div>
                {children}
              </Dialog.Popup>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}
