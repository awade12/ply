import { describeEvent, describeTime, groupEvents, type IssueEvent } from '@tracker/client'
import { reactions } from '@tracker/contract'
import { useState } from 'react'
import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { useWork } from '../../../shared/data/work.tsx'
import { Avatar } from '../../../shared/mark/who/avatar.tsx'
import { Words } from '../../../shared/text/words.tsx'
import { Markdown } from '../../../shared/writing/markdown.tsx'
import { isSent } from './add-comment.ts'

const recentCount = 8
const unbrokenSpace = '\u00a0'

export function ActivityList({ events }: { events: IssueEvent[] }) {
  const [hasOlder, setHasOlder] = useState(false)
  const groups = groupEvents(events)
  const olderCount = groups.length - recentCount
  const isLong = olderCount > 2
  const shown = isLong && !hasOlder ? groups.slice(-recentCount) : groups
  return (
    <View className="gap-5.5 px-6 pt-9">
      {isLong && !hasOlder && (
        <Press label={`Show ${olderCount} older`} hitSlop={8} onPress={() => setHasOlder(true)}>
          <Words className="text-[15px] leading-5 font-medium text-ink-soft">
            Show {olderCount} older
          </Words>
        </Press>
      )}
      {shown.map(({ latest }) => (
        <ActivityItem key={latest.id} event={latest} />
      ))}
    </View>
  )
}

function ActivityItem({ event }: { event: IssueEvent }) {
  const { workspace } = useWork()
  const actor = workspace.people.find(({ id }) => id === event.actorId)
  const { action, note } = describeEvent(event, workspace.people)
  const through = event.through ? ` with ${event.through}` : ''
  const name = actor?.name ?? 'Someone'
  const time = isSent(event) ? describeTime(event.createdAt) : 'Not sent yet'
  if (event.kind !== 'commented') {
    return (
      <View className="flex-row gap-3">
        <View className="w-8 items-center">
          <Avatar person={actor} size="small" />
        </View>
        <View className="flex-1 gap-1 pt-1">
          <Words className="text-[15px] leading-5 text-ink-muted">
            {`${name}${through} ${action} ${`· ${time}`.replaceAll(' ', unbrokenSpace)}`}
          </Words>
          {note && <Words className="text-base leading-[23px] text-ink-soft">{note}</Words>}
        </View>
      </View>
    )
  }
  return (
    <View className="flex-row gap-3">
      <Avatar person={actor} />
      <View className="flex-1 gap-1">
        <View className="flex-row items-baseline gap-2">
          <Words numberOfLines={1} className="shrink text-[15px] leading-5 font-semibold text-ink">
            {`${name}${through}`}
          </Words>
          <Words className="shrink-0 text-sm leading-5 text-ink-muted">{time}</Words>
        </View>
        <Markdown text={note ?? ''} tone="text-base leading-[23px] text-ink" />
        {event.reactions.length > 0 && (
          <Words className="pt-0.5 text-sm leading-5 text-ink-muted">
            {reactions
              .flatMap(({ name: kind, emoji }) => {
                const count = event.reactions.find((one) => one.name === kind)?.personIds.length
                return count ? `${emoji} ${count}` : []
              })
              .join('   ')}
          </Words>
        )}
      </View>
    </View>
  )
}
