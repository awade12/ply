import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { Workspace } from '../../team/workspace-queries.ts'
import { TeamBackdrop } from './group/team-backdrop.tsx'
import { SidebarContent } from './sidebar-content.tsx'

type FloatingSidebarProps = { workspace: Workspace; onClose: () => void }

export function FloatingSidebar({ workspace, onClose }: FloatingSidebarProps) {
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
        <TeamBackdrop workspace={workspace} />
        <SidebarContent workspace={workspace} onLeave={onClose} />
      </motion.nav>
    </>
  )
}
