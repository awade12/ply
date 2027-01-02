// VoiceOver can't swipe a row open, so a row that can be passed offers that as an action instead.
import type { Person } from '@tracker/client'
import { View } from 'react-native'
import { Press } from '../../shared/button/press.tsx'
import { Avatar } from '../../shared/mark/who/avatar.tsx'
import { Words } from '../../shared/text/words.tsx'

type IssueLineProps = {
  person?: Person
  title: string
  note: string
  tone?: string
  onPress: () => void
  onPass?: () => void
}

export function IssueLine({
  person,
  title,
  note,
  tone = 'text-ink-muted',
  onPress,
  onPass,
}: IssueLineProps) {
  return (
    <Press
      label={`${title}. ${note}`}
      onPress={onPress}
      accessibilityActions={onPass && [{ name: 'pass', label: 'Pass' }]}
      onAccessibilityAction={onPass}
      className="flex-row items-center gap-3.5 bg-canvas px-6 py-3"
    >
      <Avatar person={person} />
      <View className="flex-1 gap-0.5">
        <Words
          numberOfLines={2}
          className="text-base leading-5.5 font-medium tracking-[-0.2px] text-ink"
        >
          {title}
        </Words>
        <Words numberOfLines={2} className={`text-sm leading-5 ${tone}`}>
          {note}
        </Words>
      </View>
    </Press>
  )
}
