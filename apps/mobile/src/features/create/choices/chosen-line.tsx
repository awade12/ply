import { describeDistance, priorityLabels } from '@tracker/client'
import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { useWork } from '../../../shared/data/work.tsx'
import { Words } from '../../../shared/text/words.tsx'
import type { NewIssue } from '../use-new-issue.ts'
import type { OpenChoice } from './choice-bar.tsx'

type ChosenLineProps = { draft: NewIssue['draft']; onOpen: (choice: OpenChoice) => void }

export function ChosenLine({ draft, onOpen }: ChosenLineProps) {
  const { labels } = useWork().workspace
  const { priority, dueOn, labelIds } = draft
  const names = labels.filter(({ id }) => labelIds.includes(id)).map(({ name }) => name)
  const chosen: { open: OpenChoice; text: string }[] = [
    ...(priority === 'none' ? [] : [{ open: 'priority' as const, text: priorityLabels[priority] }]),
    ...(dueOn ? [{ open: 'due' as const, text: `Due ${describeDistance(dueOn)}` }] : []),
    ...(names.length > 0 ? [{ open: 'labels' as const, text: names.join(', ') }] : []),
  ]
  if (chosen.length === 0) return null
  return (
    <View className="flex-row flex-wrap gap-x-5">
      {chosen.map(({ open, text }) => (
        <Press
          key={open}
          label={text}
          onPress={() => onOpen(open)}
          className="min-h-9 justify-center"
        >
          <Words className="text-[15px] leading-5 text-ink-muted">{text}</Words>
        </Press>
      ))}
    </View>
  )
}
