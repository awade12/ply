import { motion, useReducedMotion } from 'motion/react'
import { unfold } from '../../../shared/motion/transitions.ts'
import type { Workspace } from '../../team/workspace-queries.ts'
import { SidebarSpace } from './space/sidebar-space.tsx'
import type { Space } from './space/use-space.ts'

const stay = () => undefined

type DockedSidebarProps = { workspace: Workspace; space: Space }

export function DockedSidebar({ workspace, space }: DockedSidebarProps) {
  const isStill = useReducedMotion()
  return (
    <motion.div
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 240, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={isStill ? { duration: 0 } : unfold}
      className="flex shrink-0 justify-end overflow-hidden"
    >
      <nav aria-label="Main" className="flex w-60 shrink-0 flex-col py-1.5 pr-3 pl-1">
        <SidebarSpace workspace={workspace} space={space} onLeave={stay} />
      </nav>
    </motion.div>
  )
}
