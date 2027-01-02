import { describeSteps } from '@tracker/client'
import type { ChatStep } from '@tracker/contract'
import { View } from 'react-native'
import { Press } from '../../../shared/button/press.tsx'
import { StatusMark } from '../../../shared/mark/issue-marks.tsx'
import { PlyMark } from '../../../shared/mark/ply-mark.tsx'
import { Words } from '../../../shared/text/words.tsx'
import { openIssue } from '../../issue/open-issue.ts'

function StepIssue({ issue }: { issue: NonNullable<ChatStep['issue']> }) {
  const { name, title, status, holder } = issue
  const [team = '', number] = name.split('-')
  const facts = `${name}, ${holder ? `${holder}’s move` : 'no one’s move yet'}`
  return (
    <Press
      label={`${title}, ${facts}`}
      onPress={() => openIssue(team, Number(number))}
      className="min-h-12 flex-row gap-3 py-1"
    >
      <View className="h-6 justify-center">
        <StatusMark status={status} />
      </View>
      <View className="flex-1">
        <Words className="text-[17px] leading-6 font-medium text-ink">{title}</Words>
        <Words className="text-[15px] leading-5 text-ink-muted">{facts}</Words>
      </View>
    </Press>
  )
}

export function ChatSteps({ steps }: { steps: ChatStep[] }) {
  const others = steps.filter(({ issue }) => !issue)
  return (
    <View className="gap-2">
      {others.length > 0 && (
        <View className="flex-row gap-2.5">
          <View className="h-5.5 justify-center">
            <PlyMark className="h-4 w-3.5" />
          </View>
          <Words className="flex-1 text-[15px] leading-5.5 text-ink-muted">
            {describeSteps(others)}
          </Words>
        </View>
      )}
      {steps.map(({ id, issue }) => issue && <StepIssue key={id} issue={issue} />)}
    </View>
  )
}
