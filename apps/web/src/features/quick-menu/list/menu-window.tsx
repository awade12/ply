import { Dialog } from '@base-ui/react/dialog'
import { AnimatePresence, motion } from 'motion/react'
import { type ReactNode, useRef } from 'react'

type MenuWindowProps = {
  label?: string
  isOpen: boolean
  shouldReturnFocus: () => boolean
  onBack?: () => void
  onClose: () => void
  children: ReactNode
}

export function MenuWindow(props: MenuWindowProps) {
  const {
    label = 'Search and quick menu',
    isOpen,
    shouldReturnFocus,
    onBack,
    onClose,
    children,
  } = props
  const popup = useRef<HTMLDivElement>(null)
  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(open, { reason }) => {
        if (open) return
        if (reason === 'escape-key' && onBack) onBack()
        else onClose()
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
              className="fixed inset-0 z-30 bg-canvas/72"
            />
            <div className="pointer-events-none fixed inset-0 z-30 flex justify-center sm:px-4 sm:pt-28 sm:pb-4">
              <Dialog.Popup
                ref={popup}
                aria-label={label}
                initialFocus={() => popup.current?.querySelector<HTMLElement>('[data-menu-field]')}
                finalFocus={shouldReturnFocus}
                render={
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98, y: -8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98, y: -4 }}
                  />
                }
                className="pointer-events-auto flex w-full flex-col overflow-hidden bg-popup outline-none max-sm:h-dvh sm:h-fit sm:max-h-full sm:max-w-[680px] sm:rounded-[14px] sm:border sm:border-line-strong sm:shadow-2xl sm:shadow-black/70"
              >
                {children}
              </Dialog.Popup>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}
