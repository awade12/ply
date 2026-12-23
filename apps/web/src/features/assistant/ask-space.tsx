// The chat sits beside the page and stays there while the page changes. Without room for both, it lies on top.
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { cascade, unfold } from '../../shared/motion/transitions.ts'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { AskContext } from './ask-context.ts'
import { AskPanel } from './ask-panel.tsx'
import { useChat } from './chat/use-chat.ts'

const wideScreen = window.matchMedia('(width >= 64rem)')

function watchWidth(onChange: () => void) {
  wideScreen.addEventListener('change', onChange)
  return () => wideScreen.removeEventListener('change', onChange)
}

export function AskSpace({ context, children }: { context: IssueContext; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const isWide = useSyncExternalStore(watchWidth, () => wideScreen.matches)
  const isStill = useReducedMotion()
  const chat = useChat(context.workspace.id)
  const field = useRef<HTMLTextAreaElement>(null)
  const previous = useRef<Element>(null)

  const open = useCallback(() => {
    previous.current = document.activeElement
    setIsOpen(true)
  }, [])
  const close = useCallback(() => {
    setIsOpen(false)
    if (previous.current instanceof HTMLElement) previous.current.focus()
  }, [])
  const toggle = isOpen ? close : open
  const { isWorking } = chat
  const ask = useMemo(
    () => ({ isOpen, isWorking, open, toggle }),
    [isOpen, isWorking, open, toggle],
  )

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const isShortcut = event.key.toLowerCase() === 'j' && (event.metaKey || event.ctrlKey)
      if (!isShortcut || event.shiftKey || event.altKey) return
      event.preventDefault()
      toggle()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [toggle])

  const hidden = isWide ? { width: 0, opacity: 0 } : { x: 40, opacity: 0 }
  const shown = isWide ? { width: 392, opacity: 1 } : { x: 0, opacity: 1 }
  return (
    <AskContext value={ask}>
      <div className="flex h-dvh overflow-hidden">
        <div className="min-w-0 flex-1">{children}</div>
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.aside
              key={isWide ? 'beside' : 'above'}
              aria-label="Ask Ply"
              initial={hidden}
              animate={shown}
              exit={hidden}
              transition={isStill ? { duration: 0 } : unfold}
              onClick={({ target }) => {
                const link = target instanceof Element && target.closest('a')
                if (!isWide && link && link.origin === location.origin) setIsOpen(false)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && !event.defaultPrevented) close()
              }}
              className={
                isWide
                  ? 'shrink-0 overflow-hidden'
                  : 'fixed inset-y-0 right-0 z-20 w-full bg-canvas shadow-2xl shadow-black/60 sm:w-104'
              }
            >
              <motion.div
                variants={cascade}
                initial="hidden"
                animate="shown"
                className={`flex h-full flex-col py-2 ${isWide ? 'w-98' : ''}`}
              >
                <AskPanel context={context} chat={chat} field={field} onClose={close} />
              </motion.div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </AskContext>
  )
}
