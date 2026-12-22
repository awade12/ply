import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { keepDeletedDays } from '@tracker/contract'
import { AnimatePresence } from 'motion/react'
import type { ReactNode } from 'react'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { StatusMark } from '../issue/marks/status-mark.tsx'
import { ProjectMark } from '../project/project-tag.tsx'
import { SettingsPage } from '../settings/settings-page.tsx'
import {
  deletedQuery,
  reloadAfterDeleting,
  restoreIssue,
  restoreProject,
} from './deleted-queries.ts'
import { DeletedRow } from './deleted-row.tsx'

export function DeletedPage({ context }: { context: IssueContext }) {
  const client = useQueryClient()
  const { data } = useSuspenseQuery(deletedQuery(context.workspace.id))
  const { issues, projects } = data
  const restore = useMutation({
    mutationFn: (send: () => Promise<unknown>) => send(),
    onSuccess: () => reloadAfterDeleting(client),
  })
  const shared = { context, isBusy: restore.isPending }
  return (
    <SettingsPage
      title="Deleted"
      intro={`You can bring things back for ${keepDeletedDays} days. After that they're gone for good.`}
      error={restore.error}
    >
      {issues.length + projects.length === 0 && (
        <p className="font-normal text-ink-muted">
          Nothing here. Issues and projects you delete will show up.
        </p>
      )}
      <div className="flex flex-col gap-8">
        {projects.length > 0 && (
          <DeletedGroup title="Projects">
            {projects.map(({ id, name, color, ...rest }) => (
              <DeletedRow
                key={id}
                {...shared}
                {...rest}
                mark={<ProjectMark color={color} />}
                title={name}
                onRestore={() => restore.mutate(() => restoreProject(id))}
              />
            ))}
          </DeletedGroup>
        )}
        {issues.length > 0 && (
          <DeletedGroup title="Issues">
            {issues.map(({ id, title, teamCode, number, status, deletedAt, deleterId }) => (
              <DeletedRow
                key={id}
                {...shared}
                deletedAt={deletedAt}
                deleterId={deleterId}
                mark={<StatusMark status={status} />}
                title={`${teamCode}-${number} ${title}`}
                onRestore={() => restore.mutate(() => restoreIssue(id))}
              />
            ))}
          </DeletedGroup>
        )}
      </div>
    </SettingsPage>
  )
}

function DeletedGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-1 font-normal text-ink-muted">{title}</h2>
      <ul>
        <AnimatePresence initial={false}>{children}</AnimatePresence>
      </ul>
    </section>
  )
}
