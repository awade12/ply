import {
  countDays,
  describeBlockers,
  describeDays,
  type Issue,
  isWaiting,
  shortenName,
} from '@tracker/client'
import * as Haptics from 'expo-haptics'
import { useState } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Press } from '../../../shared/button/press.tsx'
import { useChangeIssue } from '../../../shared/data/use-change-issue.ts'
import { useWork } from '../../../shared/data/work.tsx'
import { Icon } from '../../../shared/mark/icon.tsx'
import { Avatar } from '../../../shared/mark/who/avatar.tsx'
import { Words } from '../../../shared/text/words.tsx'

const barShadow = '0 12px 32px rgba(0, 0, 0, 0.5)'

type MovePanelProps = {
  issue: Issue
  onLayout: (height: number) => void
  onPass: () => void
  onComment: () => void
}

function describeMove(issue: Issue, holderName?: string, isYours?: boolean) {
  if (issue.status === 'done') return 'Done'
  if (!holderName) return 'No one has this yet'
  if (isWaiting(issue)) return isYours ? 'Yours next' : `${holderName} is next`
  if (isYours) return 'Your move'
  const held = issue.heldSince ? `, ${describeDays(countDays(issue.heldSince))}` : ''
  return `${holderName}'s move${held}`
}

export function MovePanel({ issue, onLayout, onPass, onComment }: MovePanelProps) {
  const { bottom } = useSafeAreaInsets()
  const { workspace, userId } = useWork()
  const change = useChangeIssue()
  const [isOpen, setIsOpen] = useState(false)
  const holder = workspace.people.find(({ id }) => id === issue.holderId)
  const isYours = holder?.id === userId
  const isDone = issue.status === 'done'
  const isBlocked = isWaiting(issue)
  const hasStarted = issue.status === 'in-progress' || issue.status === 'in-review'
  const note = isBlocked ? `Can start after ${describeBlockers(issue)}` : issue.nextStep
  const tone = isYours && !isDone && !isBlocked ? 'text-accent' : 'text-ink'

  function finish() {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    change.mutate({ issueId: issue.id, change: { status: 'done' } })
  }

  const main = isDone
    ? undefined
    : !isYours
      ? {
          name: 'Take it',
          act: () => change.mutate({ issueId: issue.id, change: { holderId: userId } }),
        }
      : hasStarted
        ? { name: 'Mark done', act: finish }
        : {
            name: 'Start',
            act: () => change.mutate({ issueId: issue.id, change: { status: 'in-progress' } }),
          }

  return (
    <View
      pointerEvents="box-none"
      onLayout={({ nativeEvent }) => onLayout(nativeEvent.layout.height + bottom)}
      style={{ bottom: Math.max(bottom - 4, 16) }}
      className="absolute inset-x-4"
    >
      <Press
        disabled={!note || isDone}
        accessibilityHint={isOpen ? 'Shows less' : 'Shows all of it'}
        onPress={() => setIsOpen(!isOpen)}
        className="flex-row gap-3 px-2 pb-4"
      >
        <Avatar person={holder} />
        <View className="flex-1 pt-1">
          <Words className={`text-[17px] leading-6 font-semibold ${tone}`}>
            {describeMove(issue, holder && shortenName(holder), isYours)}
          </Words>
          {note && !isDone && (
            <Words
              numberOfLines={isOpen ? undefined : 3}
              className="pt-0.5 text-[15px] leading-[21px] text-ink-soft"
            >
              {note}
            </Words>
          )}
        </View>
      </Press>
      <View
        style={{ boxShadow: barShadow }}
        className="h-15 flex-row items-center rounded-full bg-selected p-1.5"
      >
        <Press
          label="Comment"
          onPress={onComment}
          className={`h-12 flex-row items-center justify-center gap-2.5 rounded-full ${isDone ? 'flex-1' : 'w-14'}`}
        >
          <Icon name="speech" className="size-6 text-ink" />
          {isDone && (
            <Words className="text-[17px] leading-6 font-semibold text-ink">Comment</Words>
          )}
        </Press>
        {main && (
          <>
            <Press
              label="Pass to…"
              onPress={onPass}
              className="h-12 flex-1 items-center justify-center"
            >
              <Words className="text-[17px] leading-6 font-semibold text-ink">Pass to…</Words>
            </Press>
            <Press
              label={main.name}
              onPress={main.act}
              className="h-12 flex-1 items-center justify-center rounded-full bg-accent"
            >
              <Words className="text-[17px] leading-6 font-semibold text-accent-ink">
                {main.name}
              </Words>
            </Press>
          </>
        )}
      </View>
    </View>
  )
}
