import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { gentle } from '../motion/transitions.ts'
import { Button } from '../ui/button.tsx'

const shownMilliseconds = 8000

type UndoMessageProps = {
  deletedId?: string | number
  text: string
  isBusy: boolean
  onUndo: () => void
  onClose: () => void
}

export function UndoMessage({ deletedId, text, isBusy, onUndo, onClose }: UndoMessageProps) {
  useEffect(() => {
    if (deletedId === undefined) return
    const timer = setTimeout(onClose, shownMilliseconds)
    return () => clearTimeout(timer)
  }, [deletedId, onClose])

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-6 z-20 flex justify-center"
    >
      <AnimatePresence>
        {deletedId !== undefined && (
          <motion.div
            key={deletedId}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={gentle}
            className="pointer-events-auto flex h-11 min-w-0 items-center gap-4 rounded-[11px] border border-line-strong bg-popup pr-1.5 pl-4 shadow-2xl shadow-black/60"
          >
            <span className="max-w-72 truncate">{text}</span>
            <Button disabled={isBusy} onClick={onUndo}>
              Undo
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
