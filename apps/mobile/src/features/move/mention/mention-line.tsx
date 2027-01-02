import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type Mention, shortenName } from '@tracker/client'
import { showMentions, stripMarkdown } from '@tracker/contract'
import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { useWork } from '../../../shared/data/work.tsx'
import { Words } from '../../../shared/text/words.tsx'
import { openIssue } from '../../issue/open-issue.ts'
import { IssueLine } from '../issue-line.tsx'
import { createFinishMention } from './finish-mention.ts'

export function MentionLine({ mention }: { mention: Mention }) {
  const { api, workspace } = useWork()
  const actor = workspace.people.find(({ id }) => id === mention.actorId)
  const finish = useMutation(createFinishMention(useQueryClient(), api))
  return (
    <View className="flex-row items-center">
      <View className="flex-1">
        <IssueLine
          person={actor}
          title={stripMarkdown(showMentions(mention.text))}
          note={`${actor ? shortenName(actor) : 'Someone'} in ${mention.title}`}
          onPress={() => openIssue(mention.teamCode, mention.number)}
        />
      </View>
      <Press
        label="Got it"
        onPress={() => finish.mutate(mention.commentId)}
        className="min-h-11 justify-center pr-6 pl-1"
      >
        <Words className="text-[15px] leading-5 font-medium text-ink-soft">Got it</Words>
      </Press>
    </View>
  )
}
