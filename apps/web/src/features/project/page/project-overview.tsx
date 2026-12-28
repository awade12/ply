import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import type { UpdateProjectInput } from '@tracker/contract'
import { motion } from 'motion/react'
import { cascade, rise } from '../../../shared/motion/transitions.ts'
import { ProgressBlocks } from '../../../shared/progress/progress-blocks.tsx'
import { EditableText } from '../../../shared/text/editable-text.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useDeleteProject } from '../../deleted/use-delete.ts'
import { RecentDocs } from '../../document/list/recent-docs.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { projectIssuesQuery } from '../../issue/data/issue-queries.ts'
import { type Project, updateProject } from '../projects-query.ts'
import { ProjectProperties } from './project-properties.tsx'
import { ProjectShell } from './project-shell.tsx'
import { WhoHasWhat } from './who-has-what.tsx'

export function ProjectOverview({ project, context }: { project: Project; context: IssueContext }) {
  const { workspace } = context
  const { data: issues } = useSuspenseQuery(projectIssuesQuery(project.id))
  const queryClient = useQueryClient()
  const change = useMutation({
    mutationFn: (input: UpdateProjectInput) => updateProject(project.id, input),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['projects'] }),
  })
  const remove = useDeleteProject(workspace)
  const error = change.error ?? remove.error
  return (
    <ProjectShell
      workspace={workspace}
      project={project}
      actions={
        <Button
          look="bare"
          size="icon"
          aria-label="Delete project"
          title="Delete project"
          disabled={remove.isPending}
          onClick={() => remove.mutate(project)}
        >
          <Icon name="trash" />
        </Button>
      }
    >
      <motion.div
        variants={cascade}
        initial="hidden"
        animate="shown"
        className="mx-auto grid max-w-[1120px] grid-cols-1 items-start gap-x-14 gap-y-8 px-5 pt-10 pb-16 @5xl:grid-cols-[minmax(0,1fr)_272px]"
      >
        <div className="flex min-w-0 flex-col gap-8">
          <motion.div variants={rise} className="flex flex-col gap-1">
            <EditableText
              label="Name"
              value={project.name}
              maxLength={80}
              isRequired
              onSave={(name) => change.mutate({ name })}
              className="text-title font-semibold"
            />
            <EditableText
              label="Summary"
              placeholder="What will be different when it's done?"
              value={project.summary}
              maxLength={500}
              onSave={(summary) => change.mutate({ summary })}
              className="text-[15px] leading-6 font-normal text-ink-soft"
            />
            {error && (
              <p role="alert" className="text-danger">
                {error.message}
              </p>
            )}
          </motion.div>
          <motion.div variants={rise}>
            <ProgressBlocks
              doneCount={project.doneCount}
              activeCount={project.activeCount}
              issueCount={project.issueCount}
            />
          </motion.div>
          <motion.div variants={rise}>
            <RecentDocs project={project} workspace={workspace} />
          </motion.div>
        </div>
        <motion.aside variants={rise} className="flex flex-col gap-7 @5xl:pt-2">
          <WhoHasWhat issues={issues} context={context} />
          <ProjectProperties
            project={project}
            people={workspace.people}
            onChange={(input) => change.mutate(input)}
          />
        </motion.aside>
      </motion.div>
    </ProjectShell>
  )
}
