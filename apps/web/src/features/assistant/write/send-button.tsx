import { AnimatePresence, motion } from 'motion/react'
import { quick } from '../../../shared/motion/transitions.ts'
import { Icon } from '../../../shared/ui/icon.tsx'

type SendButtonProps = { isWorking: boolean; canSend: boolean; onStop: () => void }

const place = 'col-start-1 row-start-1'
const round = 'grid size-7 place-items-center rounded-full'

export function SendButton({ isWorking, canSend, onStop }: SendButtonProps) {
  return (
    <span className="grid size-7 shrink-0">
      <AnimatePresence initial={false}>
        {isWorking ? (
          <motion.span
            key="stop"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={quick}
            className={place}
          >
            <motion.button
              type="button"
              aria-label="Stop"
              title="Stop"
              onClick={onStop}
              whileTap={{ scale: 0.9 }}
              className={`${round} bg-chip text-ink transition-colors hover:bg-line-strong`}
            >
              <span className="size-2.5 rounded-[2px] bg-current" />
            </motion.button>
          </motion.span>
        ) : (
          <motion.span
            key="send"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={quick}
            className={place}
          >
            <motion.button
              type="submit"
              aria-label="Send"
              title="Send"
              disabled={!canSend}
              whileTap={{ scale: 0.9 }}
              className={`${round} bg-ink text-canvas transition-opacity disabled:opacity-30`}
            >
              <Icon name="send" />
            </motion.button>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}
