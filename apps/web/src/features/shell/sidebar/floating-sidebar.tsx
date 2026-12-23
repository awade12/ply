import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { Workspace } from '../../team/workspace-queries.ts'
import { SidebarBackdrop } from './space/sidebar-backdrop.tsx'
import { SidebarSpace } from './space/sidebar-space.tsx'
import type { Space } from './space/use-space.ts'

type FloatingSidebarProps = { workspace: Workspace; space: Space; onClose: () => void }

export function FloatingSidebar({ workspace, space, onClose }: FloatingSidebarProps) {
  const panel = useRef<HTMLElement>(null)

  useEffect(() => {
    const previous = document.activeElement
    panel.current?.focus()
    return () => {
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [])

  return (
    <>
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-20 bg-black/40"
      />
      <motion.nav
        ref={panel}
        tabIndex={-1}
        aria-label="Main"
        initial={{ x: -280, opacity: 0.4 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -280, opacity: 0 }}
        className="fixed inset-y-2 left-2 z-20 flex w-64 flex-col overflow-hidden rounded-[14px] border border-line-strong bg-popup p-2.5 shadow-2xl shadow-black/60 outline-none"
      >
        <SidebarBackdrop workspace={workspace} space={space} />
        <SidebarSpace workspace={workspace} space={space} onLeave={onClose} />
      </motion.nav>
    </>
  )
}
