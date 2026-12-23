import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { unfold } from '../../../../shared/motion/transitions.ts'
import { useGlide } from '../../../../shared/motion/use-glide.ts'
import { NotesSidebar } from '../../../notes/sidebar/notes-sidebar.tsx'
import type { Workspace } from '../../../team/workspace-queries.ts'
import { SidebarContent } from '../sidebar-content.tsx'
import type { Space } from './use-space.ts'

const away = { main: { x: '-60%', opacity: 0 }, notes: { x: '100%', opacity: 0 } }

type SidebarSpaceProps = { workspace: Workspace; space: Space; onLeave: () => void }

export function SidebarSpace({ workspace, space, onLeave }: SidebarSpaceProps) {
  const isStill = useReducedMotion()
  const { style, handlers } = useGlide()
  const Content = space === 'notes' ? NotesSidebar : SidebarContent
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]">
      <AnimatePresence initial={false}>
        <motion.div
          key={space}
          initial={away[space]}
          animate={{ x: 0, opacity: 1 }}
          exit={away[space]}
          transition={isStill ? { duration: 0 } : unfold}
          {...handlers}
          className="relative isolate flex min-h-0 flex-col [grid-area:1/1]"
        >
          <motion.span
            aria-hidden="true"
            style={style}
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 rounded-lg bg-ink/8"
          />
          <Content workspace={workspace} onLeave={onLeave} />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
