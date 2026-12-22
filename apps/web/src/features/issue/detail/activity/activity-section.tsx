// The parts stay on the page while hidden, so a half-written comment is still there when it opens again.
import { useRouterState } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { type ReactNode, useId, useState } from 'react'
import { Fold } from '../../../../shared/motion/fold.tsx'
import { rise } from '../../../../shared/motion/transitions.ts'
import { Icon } from '../../../../shared/ui/icon.tsx'

const storageKey = 'activity'

export function ActivitySection({ children }: { children: ReactNode }) {
  const id = useId()
  const isLinked = useRouterState({
    select: ({ location }) => location.hash.startsWith('comment-'),
  })
  const [isOpen, setIsOpen] = useState(
    () => isLinked || localStorage.getItem(storageKey) !== 'hidden',
  )

  function toggle() {
    setIsOpen(!isOpen)
    localStorage.setItem(storageKey, isOpen ? 'hidden' : 'shown')
  }

  return (
    <motion.section variants={rise} aria-label="Activity" className="self-end">
      <h2 className="text-[15px] leading-6 font-semibold">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={id}
          title={isOpen ? 'Hide activity' : 'Show activity'}
          onClick={toggle}
          className="group flex items-center gap-1.5"
        >
          Activity
          <Icon
            name="next"
            className={`text-ink-muted transition group-hover:text-ink motion-reduce:transition-none ${isOpen ? 'rotate-90' : ''}`}
          />
        </button>
      </h2>
      <Fold id={id} isOpen={isOpen}>
        <div className="pt-2">{children}</div>
      </Fold>
    </motion.section>
  )
}
