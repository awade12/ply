import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { lazy, Suspense, useState } from 'react'
import { describeExactMoment } from '../../../shared/date/days.ts'
import { gentle } from '../../../shared/motion/transitions.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { documentQuery, restoreVersion, versionQuery, versionsQuery } from '../documents-query.ts'
import { VersionList } from './version-list.tsx'
import { VersionText } from './version-text.tsx'

const BoardPicture = lazy(() => import('../../board/pictures/board-picture.tsx'))

type HistoryScreenProps = { documentId: string; projectId: string | null; context: IssueContext }

export function HistoryScreen({ documentId, projectId, context }: HistoryScreenProps) {
  const { people } = context.workspace
  const [chosenId, setChosenId] = useState<string>()
  const { data: versions, error } = useQuery(versionsQuery(documentId))
  const selected = versions?.find(({ id }) => id === chosenId) ?? versions?.[0]
  const isOlder = selected !== versions?.[0]
  const { data: shown } = useQuery({
    ...versionQuery(documentId, selected?.id ?? ''),
    enabled: Boolean(selected),
  })
  const client = useQueryClient()
  const navigate = useNavigate()
  const restore = useMutation({
    mutationFn: (versionId: string) => restoreVersion(documentId, versionId),
    onSuccess: async () => {
      await client.fetchQuery(documentQuery(documentId))
      await client.invalidateQueries({ queryKey: ['documents'] })
      await navigate({ to: '.', search: { doc: documentId } })
    },
  })
  const editor = people.find(({ id }) => id === shown?.version.editorId)
  const isBoard = shown?.version.content.type === 'board'
  const problem = error ?? restore.error

  return (
    <div className="flex h-full @max-xl:flex-col">
      <div className="min-h-0 min-w-0 flex-1 scroll-fade overflow-y-auto">
        {shown && (
          <article className="mx-auto max-w-[680px] px-5 pt-11">
            <h2 className="text-title font-semibold">{shown.version.title || 'Untitled'}</h2>
            <p className="mt-2 mb-6 font-normal text-ink-muted">
              {describeExactMoment(shown.version.savedAt)}, changed by{' '}
              {editor?.name ?? 'someone who left'}
              {shown.previous && !isBoard && '. Green was added, red was removed.'}
            </p>
            {isBoard ? (
              <Suspense>
                <BoardPicture content={shown.version.content} />
              </Suspense>
            ) : (
              <VersionText
                key={shown.version.id + shown.version.savedAt}
                content={shown.version.content}
                previous={shown.previous?.content ?? null}
                projectId={projectId}
                context={context}
              />
            )}
          </article>
        )}
        {versions?.length === 0 && (
          <p className="mx-auto max-w-[680px] px-5 pt-11 font-normal text-ink-soft">
            No history yet. Changes you make will show up here.
          </p>
        )}
      </div>
      <motion.aside
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={gentle}
        aria-label="History"
        className="flex w-75 shrink-0 flex-col @max-xl:h-2/5 @max-xl:w-full @max-xl:bg-raised"
      >
        <div className="flex h-13 shrink-0 items-center justify-between pr-3 pl-5">
          <h3 className="font-semibold">History</h3>
          <Link
            to="."
            search={{ doc: documentId }}
            aria-label="Close history"
            className="grid size-7 place-items-center rounded-[7px] text-ink-soft hover:bg-selected hover:text-ink"
          >
            <Icon name="close" />
          </Link>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2.5">
          <VersionList
            versions={versions ?? []}
            selectedId={selected?.id}
            people={people}
            onSelect={setChosenId}
          />
        </div>
        {problem && (
          <p role="alert" className="px-4 pt-3 text-danger">
            {problem.message}
          </p>
        )}
        {selected && isOlder && (
          <div className="flex shrink-0 flex-col gap-2.5 p-4">
            <p className="text-xs font-normal text-ink-soft">
              What you have now stays in the history, so you can always come back to it.
            </p>
            <Button
              look="main"
              disabled={restore.isPending}
              onClick={() => restore.mutate(selected.id)}
            >
              Restore this version
            </Button>
          </div>
        )}
      </motion.aside>
    </div>
  )
}
