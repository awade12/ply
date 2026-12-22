import { useSuspenseQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { useState } from 'react'
import { cascade, rise } from '../../../shared/motion/transitions.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { AppShell } from '../../shell/app-shell.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { projectsQuery } from '../projects-query.ts'
import { NewProjectDialog } from './new-project-dialog.tsx'
import { ProjectRow } from './project-row.tsx'

export function ProjectsScreen({ workspace }: { workspace: Workspace }) {
  const { data: projects } = useSuspenseQuery(projectsQuery(workspace.id))
  const [isCreating, setIsCreating] = useState(false)
  return (
    <AppShell
      workspace={workspace}
      header={
        <>
          <h1 className="flex-1">Projects</h1>
          <Button
            look="main"
            size="icon"
            aria-label="New project"
            onClick={() => setIsCreating(true)}
          >
            <Icon name="plus" />
          </Button>
        </>
      }
    >
      {projects.length > 0 ? (
        <motion.ul variants={cascade} initial="hidden" animate="shown">
          {projects.map((project) => (
            <ProjectRow key={project.id} project={project} workspace={workspace} />
          ))}
        </motion.ul>
      ) : (
        <motion.div
          variants={cascade}
          initial="hidden"
          animate="shown"
          className="mx-auto flex max-w-sm flex-col items-start px-5 pt-[22vh]"
        >
          <motion.h2 variants={rise} className="text-xl font-semibold tracking-tight">
            No projects yet
          </motion.h2>
          <motion.p
            variants={rise}
            className="mt-1.5 mb-5 text-[15px] leading-6 font-normal text-ink-soft"
          >
            A project keeps a bigger piece of work together: its issues, notes and decisions.
          </motion.p>
          <motion.div variants={rise}>
            <Button look="main" onClick={() => setIsCreating(true)}>
              New project
            </Button>
          </motion.div>
        </motion.div>
      )}
      <NewProjectDialog
        workspace={workspace}
        isOpen={isCreating}
        onClose={() => setIsCreating(false)}
      />
    </AppShell>
  )
}
