// The open team's avatar, large and blurred. It stays dim enough for text on top, even for bright avatars.
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useProjects } from '../../../project/project-tag.tsx'
import { TeamAvatar } from '../../../team/avatar/team-avatar.tsx'
import type { Workspace } from '../../../team/workspace-queries.ts'
import { useOpenTeam } from './use-open-team.ts'

export function TeamBackdrop({ workspace }: { workspace: Workspace }) {
  const team = useOpenTeam(workspace, useProjects(workspace))
  const fade = { duration: useReducedMotion() ? 0 : 0.45 }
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
        {team && (
          <motion.div
            key={team.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            transition={fade}
            className="absolute -top-22 -left-22 size-110 blur-[36px]"
          >
            <TeamAvatar id={team.id} teams={workspace.teams} className="size-full rounded-none!" />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
