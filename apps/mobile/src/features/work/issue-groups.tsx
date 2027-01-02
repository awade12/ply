import { type Issue, statusLabels } from '@tracker/client'
import { type IssueStatus, issueStatuses } from '@tracker/contract'
import { View } from 'react-native'
import { Words } from '../../shared/text/words.tsx'

export const groupIssues = (issues: Issue[]) =>
  issueStatuses
    .map((status) => ({ status, data: issues.filter((issue) => issue.status === status) }))
    .filter(({ data }) => data.length > 0)

export function GroupTitle({ status, count }: { status: IssueStatus; count: number }) {
  return (
    <View accessibilityRole="header" className="flex-row gap-2 px-6 pt-5 pb-1">
      <Words className="text-sm leading-5 font-medium text-ink-muted">{statusLabels[status]}</Words>
      <Words className="text-sm leading-5 text-quiet">{count}</Words>
    </View>
  )
}
