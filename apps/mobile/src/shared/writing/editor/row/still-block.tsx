// What isn't words: pictures, issues and lines. Each has an x while someone is writing.
import { useQueries } from '@tanstack/react-query'
import { describeMissing, findTeamOf } from '@tracker/client'
import { View } from 'react-native'
import { z } from 'zod'
import { IssueRow } from '../../../../features/issue/issue-row.tsx'
import { Press } from '../../../button/press.tsx'
import { issuesQuery } from '../../../data/queries.ts'
import { useWork } from '../../../data/work.tsx'
import { Icon } from '../../../mark/icon.tsx'
import { isOnPhone, Picture } from '../../../picture/picture.tsx'
import { Words } from '../../../text/words.tsx'
import { readText } from '../../rows/row-text.ts'
import type { Block } from '../../rows/rows.ts'

const usualRatio = 4 / 3
const pictureFacts = z.object({
  imageId: z.string().optional(),
  uri: z.string().refine(isOnPhone).optional().catch(undefined),
  caption: z.string().nullish(),
  width: z.coerce.number().positive().nullish().catch(null),
  height: z.coerce.number().positive().nullish().catch(null),
})

function IssueInNote({ issueId }: { issueId: unknown }) {
  const work = useWork()
  const { api, workspace } = work
  const { issues, isLoading } = useQueries({
    queries: workspace.teams.map(({ id }) => issuesQuery(api, id)),
    combine: (results) => ({
      issues: results.flatMap(({ data }) => data ?? []),
      isLoading: results.some(({ isPending }) => isPending),
    }),
  })
  const issue = issues.find(({ id }) => id === issueId)
  if (issue) {
    return (
      <View className="-mx-6">
        <IssueRow issue={issue} code={findTeamOf(work, issue).code} />
      </View>
    )
  }
  return (
    <Words className="py-2 text-base leading-6 text-ink-muted">
      {isLoading ? 'Loading…' : describeMissing(work)}
    </Words>
  )
}

function BlockView({ block }: { block: Block }) {
  if (block.type === 'issueBlock') return <IssueInNote issueId={block.attrs?.issueId} />
  if (block.type === 'horizontalRule') return <View className="my-3 h-px bg-line-strong" />
  const { data: picture } = pictureFacts.safeParse(block.attrs)
  const path = picture?.imageId ? `/api/images/${picture.imageId}` : picture?.uri
  if (block.type !== 'imageBlock' || !picture || !path) {
    return (
      <Words className="text-base leading-6 text-ink-muted">
        {readText(block) || 'Open this note in the browser to see what’s here.'}
      </Words>
    )
  }
  const { caption, width, height } = picture
  return (
    <View className="gap-2 py-1">
      <Picture
        path={path}
        label={caption ?? ''}
        ratio={width && height ? width / height : usualRatio}
        className="w-full rounded-2xl bg-raised"
      />
      {caption && <Words className="text-[15px] leading-5 text-ink-muted">{caption}</Words>}
    </View>
  )
}

export function StillBlock({ block, onRemove }: { block: Block; onRemove?: () => void }) {
  const isPicture = block.type === 'imageBlock'
  return (
    <View className={isPicture ? '' : 'flex-row items-center'}>
      <View className={isPicture ? '' : 'flex-1'}>
        <BlockView block={block} />
      </View>
      {onRemove && (
        <Press
          label="Remove"
          hitSlop={8}
          onPress={onRemove}
          className={`size-8 items-center justify-center rounded-full ${isPicture ? 'absolute top-3.5 right-2.5 bg-black/60' : 'ml-3 bg-press'}`}
        >
          <Icon name="close" className={`size-4.5 ${isPicture ? 'text-white' : 'text-ink-soft'}`} />
        </Press>
      )}
    </View>
  )
}
