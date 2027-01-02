import { type IconName, shortenName } from '@tracker/client'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { useWork } from '../../../shared/data/work.tsx'
import { Icon } from '../../../shared/mark/icon.tsx'
import { PriorityMark } from '../../../shared/mark/issue-marks.tsx'
import { Avatar } from '../../../shared/mark/who/avatar.tsx'
import { Words } from '../../../shared/text/words.tsx'
import type { NewIssue } from '../use-new-issue.ts'
import { ChoiceSheets } from './choice-sheets.tsx'

export type OpenChoice = 'team' | 'holder' | 'priority' | 'due' | 'labels'

type ToolProps = { label: string; onPress: () => void; children: ReactNode }

function Tool({ label, onPress, children }: ToolProps) {
  return (
    <Press label={label} onPress={onPress} className="size-11 items-center justify-center">
      {children}
    </Press>
  )
}

const toolIcon = (name: IconName, isUsed: boolean) => (
  <Icon name={name} className={`size-6 ${isUsed ? 'text-ink' : 'text-ink-soft'}`} />
)

type ChoiceBarProps = {
  issue: NewIssue
  open?: OpenChoice
  onOpen: (choice?: OpenChoice) => void
}

export function ChoiceBar({ issue, open, onOpen }: ChoiceBarProps) {
  const { userId } = useWork()
  const { people, draft } = issue
  const { holderId, priority, dueOn, labelIds } = draft
  const holder = people.find(({ id }) => id === holderId)
  const move = holder?.id === userId ? 'Your move' : holder && `${shortenName(holder)}'s move`
  return (
    <View className="-mr-2.5 flex-row items-center">
      <Press
        label={`Whose move: ${move ?? 'no one yet'}`}
        onPress={() => onOpen('holder')}
        className="min-h-11 flex-1 flex-row items-center gap-2.5"
      >
        <Avatar person={holder} />
        <Words
          numberOfLines={1}
          className={`shrink text-base leading-5.5 font-medium ${move ? 'text-ink' : 'text-ink-soft'}`}
        >
          {move ?? 'Whose move?'}
        </Words>
      </Press>
      <Tool label="Priority" onPress={() => onOpen('priority')}>
        <PriorityMark priority={priority === 'none' ? 'high' : priority} className="size-6" />
      </Tool>
      <Tool label="Due date" onPress={() => onOpen('due')}>
        {toolIcon('calendar', Boolean(dueOn))}
      </Tool>
      <Tool label="Labels" onPress={() => onOpen('labels')}>
        {toolIcon('label', labelIds.length > 0)}
      </Tool>
      <ChoiceSheets issue={issue} open={open} onClose={() => onOpen(undefined)} />
    </View>
  )
}
