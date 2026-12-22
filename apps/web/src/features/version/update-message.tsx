import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { gentle } from '../../shared/motion/transitions.ts'
import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { latestVersionQuery, openedVersionQuery } from './version-query.ts'

export function UpdateMessage() {
  const { data: opened } = useQuery(openedVersionQuery)
  const { data: latest } = useQuery(latestVersionQuery)
  const [closedBuild, setClosedBuild] = useState<string>()
  const isNew = opened && latest && latest.build !== opened.build
  const isShown = isNew && latest.build !== closedBuild

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-20 flex justify-center md:inset-x-6 md:bottom-6 md:justify-end"
    >
      <AnimatePresence>
        {isShown && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={gentle}
            className="pointer-events-auto flex h-11 items-center gap-1.5 rounded-[11px] border border-line-strong bg-popup pr-1.5 pl-4 shadow-2xl shadow-black/60"
          >
            <span className="mr-2.5">A new version of Ply is ready</span>
            <Button onClick={() => window.location.reload()}>Refresh</Button>
            <Button
              look="bare"
              size="icon"
              aria-label="Not now"
              title="Not now"
              onClick={() => setClosedBuild(latest.build)}
            >
              <Icon name="close" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
