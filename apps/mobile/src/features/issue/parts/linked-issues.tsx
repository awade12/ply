import { findTeamOf, type Issue, type IssueDetail } from '@tracker/client'
import { View } from 'react-native'
import { useWork } from '../../../shared/data/work.tsx'
import { Words } from '../../../shared/text/words.tsx'
import { IssueRow } from '../issue-row.tsx'

type GroupProps = { title: string; issues: Issue[] }

function Group({ title, issues }: GroupProps) {
  const work = useWork()
  if (issues.length === 0) return null
  return (
    <View className="pt-8">
      <Words
        accessibilityRole="header"
        className="px-6 pb-1 text-sm leading-5 font-medium text-ink-muted"
      >
        {title}
      </Words>
      {issues.map((issue) => (
        <IssueRow key={issue.id} issue={issue} code={findTeamOf(work, issue).code} />
      ))}
    </View>
  )
}

export function LinkedIssues({ detail }: { detail: IssueDetail }) {
  const { issue, parent, subIssues, waiters } = detail
  return (
    <>
      <Group title="Part of" issues={parent ? [parent] : []} />
      <Group title="Sub-issues" issues={subIssues} />
      <Group title="Waiting on this" issues={issue.status === 'done' ? [] : waiters} />
    </>
  )
}
