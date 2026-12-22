// The light behind the top of the sidebar: the open team's avatar, or the open note's cover, large and blurred.
// It stays dim enough for text on top, even for bright colors.
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { findOpen } from '../../../notes/data/page-tree.ts'
import { useOpenNote, usePages } from '../../../notes/data/use-pages.ts'
import { PageLight, readLightKey } from '../../../notes/look/page-light.tsx'
import { useProjects } from '../../../project/project-tag.tsx'
import { TeamAvatar } from '../../../team/avatar/team-avatar.tsx'
import type { Workspace } from '../../../team/workspace-queries.ts'
import { useOpenTeam } from '../group/use-open-team.ts'
import type { Space } from './use-space.ts'

type SidebarBackdropProps = { workspace: Workspace; space: Space }

export function SidebarBackdrop({ workspace, space }: SidebarBackdropProps) {
  const team = useOpenTeam(workspace, useProjects(workspace))
  const { pages } = usePages(workspace)
  const page = findOpen(pages, useOpenNote())
  const fade = { duration: useReducedMotion() ? 0 : 0.45 }
  const isInNotes = space === 'notes'
  const light = isInNotes ? page && readLightKey(page) : team?.id
  return (
    <motion.div
      aria-hidden="true"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={fade}
      className="pointer-events-none absolute top-0 left-0 -z-10 h-60 w-90 overflow-hidden mask-r-from-65% mask-b-from-20% mask-b-to-92%"
    >
      <AnimatePresence initial={false}>
        {light && (
          <motion.div
            key={light}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            transition={fade}
            className="absolute -top-22 -left-22 size-110 blur-[36px]"
          >
            {isInNotes && page && <PageLight page={page} className="size-full" />}
            {!isInNotes && (
              <TeamAvatar id={light} teams={workspace.teams} className="size-full rounded-none!" />
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
