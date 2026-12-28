import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { useCallback, useState } from 'react'
import { useDrop } from '../../../shared/file/use-drop.ts'
import { cascade, rise } from '../../../shared/motion/transitions.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useDeleteIssue } from '../../deleted/use-delete.ts'
import { AppShell } from '../../shell/app-shell.tsx'
import type { Team } from '../../team/workspace-queries.ts'
import { SaveTemplate } from '../../template/save-template.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import { issueQuery } from '../data/issue-queries.ts'
import { FileSection } from '../file/file-section.tsx'
import { UndoFile } from '../file/undo-file.tsx'
import { useUploads } from '../file/upload/use-uploads.ts'
import { ParentLine } from '../sub-issue/parent/parent-line.tsx'
import { SubIssueSection } from '../sub-issue/sub-issue-section.tsx'
import { ActivityList } from './activity/activity-list.tsx'
import { ActivitySection } from './activity/activity-section.tsx'
import { CommentForm } from './activity/comment-form.tsx'
import { UndoComment } from './activity/undo-comment.tsx'
import { IssueProperties } from './panel/issue-properties.tsx'
import { WhoseMove } from './panel/whose-move.tsx'
import { IssueText } from './text/issue-text.tsx'

type IssuePageProps = { number: string; team: Team; context: IssueContext }

export function IssuePage({ number, team, context }: IssuePageProps) {
  const { workspace } = context
  const { data } = useSuspenseQuery(issueQuery(team.id, number))
  const { issue, parent, subIssues, waiters, events, files } = data
  const [deletedId, setDeletedId] = useState<number>()
  const remove = useDeleteIssue(context)
  const closeUndo = useCallback(() => setDeletedId(undefined), [])
  const [removedId, setRemovedId] = useState<string>()
  const closeFileUndo = useCallback(() => setRemovedId(undefined), [])
  const uploads = useUploads(issue.id)
  const drop = useDrop(uploads.isReady, uploads.add)
  return (
    <AppShell
      isSeamless
      workspace={workspace}
      header={
        <>
          <Link
            to="/$workspace/$team"
            params={{ workspace: workspace.slug, team: team.code }}
            className="truncate text-ink-soft hover:text-ink"
          >
            {team.name}
          </Link>
          <span className="text-ink-muted">›</span>
          <span className="flex-1 whitespace-nowrap">
            {team.code}-{issue.number}
          </span>
          {remove.error && (
            <span role="alert" className="truncate text-danger">
              {remove.error.message}
            </span>
          )}
          {!parent && <SaveTemplate issue={issue} />}
          <Button
            look="bare"
            size="icon"
            aria-label="Delete issue"
            title="Delete issue"
            disabled={remove.isPending}
            onClick={() => remove.mutate(issue)}
          >
            <Icon name="trash" />
          </Button>
        </>
      }
    >
      <motion.div
        variants={cascade}
        initial="hidden"
        animate="shown"
        {...drop.handlers}
        className="mx-auto grid min-h-full max-w-[1120px] grid-cols-[minmax(0,1fr)] grid-rows-[auto_auto_1fr] items-start gap-x-14 gap-y-7 px-5 pt-3 pb-5 @5xl:grid-cols-[minmax(0,1fr)_272px] @5xl:grid-rows-[auto_1fr]"
      >
        <motion.div variants={rise}>
          {parent && <ParentLine parent={parent} team={team} workspace={workspace} />}
          <IssueText issue={issue} />
          <FileSection
            files={files}
            uploads={uploads}
            isOver={drop.isOver}
            onRemoved={setRemovedId}
          />
          {!parent && <SubIssueSection parent={issue} subIssues={subIssues} context={context} />}
        </motion.div>
        <motion.aside variants={rise} className="flex flex-col gap-7 @5xl:row-span-2 @5xl:pt-2">
          <WhoseMove issue={issue} waiters={waiters} context={context} />
          <IssueProperties issue={issue} context={context} />
        </motion.aside>
        <ActivitySection>
          <ActivityList
            events={events}
            teamId={team.id}
            context={context}
            onDeleted={setDeletedId}
          />
          <CommentForm key={issue.id} issue={issue} context={context} />
        </ActivitySection>
      </motion.div>
      <UndoFile fileId={removedId} onClose={closeFileUndo} />
      <UndoComment commentId={deletedId} onClose={closeUndo} />
    </AppShell>
  )
}
