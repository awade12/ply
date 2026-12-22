import { PanelButton } from '../../../shared/panel/panel-row.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { useChangeIssue } from '../data/use-change-issue.ts'
import { describeNext, describeRhythm } from './describe-repeat.ts'
import { RepeatMenu } from './repeat-menu.tsx'

export function RepeatRow({ issue, context }: { issue: Issue; context: IssueContext }) {
  const change = useChangeIssue()
  const { repeat } = issue
  return (
    <RepeatMenu
      issue={issue}
      context={context}
      onChange={(next) => change.mutate({ issueId: issue.id, change: { repeat: next } })}
      trigger={
        <PanelButton label="Repeat" mark={<Icon name="repeat" className="text-ink-soft" />}>
          {repeat ? describeRhythm(repeat.every) : 'Never'}
          {repeat && (
            <span className="ml-2 font-normal text-ink-muted">next {describeNext(repeat)}</span>
          )}
        </PanelButton>
      }
    />
  )
}
