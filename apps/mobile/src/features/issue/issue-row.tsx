import { type Issue, isWaiting, statusLabels } from '@tracker/client'
import { View } from 'react-native'
import { Press } from '../../shared/button/press.tsx'
import { useWork } from '../../shared/data/work.tsx'
import { StatusMark } from '../../shared/mark/issue-marks.tsx'
import { Avatar } from '../../shared/mark/who/avatar.tsx'
import { Words } from '../../shared/text/words.tsx'
import { openIssue } from './open-issue.ts'

export function IssueRow({ issue, code }: { issue: Issue; code: string }) {
  const { workspace, userId } = useWork()
  const holder = workspace.people.find(({ id }) => id === issue.holderId)
  const isDone = issue.status === 'done'
  const isYours = holder?.id === userId && !isDone && !isWaiting(issue)
  const move = holder ? (isYours ? 'your move' : `held by ${holder.name}`) : 'no one yet'
  return (
    <Press
      label={`${issue.title}, ${statusLabels[issue.status]}, ${move}`}
      onPress={() => openIssue(code, issue.number)}
      className="min-h-12 flex-row items-center gap-3 px-6 py-2"
    >
      <StatusMark status={issue.status} />
      <Words
        numberOfLines={2}
        className={`flex-1 text-base leading-5.5 font-medium tracking-[-0.2px] ${isDone ? 'text-ink-muted' : 'text-ink'}`}
      >
        {issue.title}
      </Words>
      <View
        className={`-mr-1 rounded-full border-2 p-0.5 ${isYours ? 'border-accent' : 'border-transparent'}`}
      >
        <Avatar person={holder} size="small" />
      </View>
    </Press>
  )
}
