import type { ReactElement } from 'react'
import { formatDay, readDay } from '../../../../shared/date/days.ts'
import { PanelButton, PanelItem, PanelStack } from '../../../../shared/panel/panel-row.tsx'
import { ChoiceMenu } from '../../../../shared/ui/choice-menu.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { RoadmapRow } from '../../../roadmap/issue/roadmap-row.tsx'
import type { IssueContext } from '../../data/issue-context.ts'
import type { Issue } from '../../data/issue-queries.ts'
import { useChangeIssue } from '../../data/use-change-issue.ts'
import { describeDistance, isLate } from '../../due/describe-due.ts'
import { DueMenu } from '../../due/due-menu.tsx'
import { findLabels, LabelMark } from '../../label/label-mark.tsx'
import { LabelMenu } from '../../label/label-menu.tsx'
import { priorityChoices, statusChoices } from '../../marks/choices.tsx'
import { priorityLabels } from '../../marks/priority-mark.tsx'
import { statusLabels } from '../../marks/status-mark.tsx'
import { MoreProperties } from './more-properties.tsx'

export function IssueProperties({ issue, context }: { issue: Issue; context: IssueContext }) {
  const { workspace } = context
  const change = useChangeIssue()
  const labels = findLabels(workspace, issue.labelIds)
  const markFor = <Value,>(choices: { value: Value; mark: ReactElement }[], value: Value) =>
    choices.find((choice) => choice.value === value)?.mark
  return (
    <section aria-label="Properties" className="flex flex-col gap-0.5">
      <ChoiceMenu
        selected={issue.status}
        choices={statusChoices}
        onChoose={(status) => change.mutate({ issueId: issue.id, change: { status } })}
        trigger={
          <PanelButton label="Status" mark={markFor(statusChoices, issue.status)}>
            {statusLabels[issue.status]}
          </PanelButton>
        }
      />
      <ChoiceMenu
        selected={issue.priority}
        choices={priorityChoices}
        onChoose={(priority) => change.mutate({ issueId: issue.id, change: { priority } })}
        trigger={
          <PanelButton label="Priority" mark={markFor(priorityChoices, issue.priority)}>
            {priorityLabels[issue.priority]}
          </PanelButton>
        }
      />
      <DueMenu
        value={issue.dueOn}
        onChange={(dueOn) => change.mutate({ issueId: issue.id, change: { dueOn } })}
        trigger={
          <PanelButton label="Due" mark={<Icon name="calendar" className="text-ink-soft" />}>
            {issue.dueOn ? formatDay(readDay(issue.dueOn)) : 'No date'}
            {issue.dueOn && issue.status !== 'done' && (
              <span
                className={`ml-2 font-normal ${isLate(issue) ? 'text-urgent' : 'text-ink-muted'}`}
              >
                {describeDistance(issue.dueOn)}
              </span>
            )}
          </PanelButton>
        }
      />
      <LabelMenu
        workspace={workspace}
        value={issue.labelIds}
        onChange={(labelIds) => change.mutate({ issueId: issue.id, change: { labelIds } })}
        trigger={
          <PanelStack label="Labels">
            {labels.map(({ id, name, color }) => (
              <PanelItem key={id} mark={<LabelMark color={color} />}>
                {name}
              </PanelItem>
            ))}
            {labels.length === 0 && <PanelItem mark={<LabelMark />}>No labels</PanelItem>}
          </PanelStack>
        }
      />
      <RoadmapRow issue={issue} context={context} />
      <MoreProperties issue={issue} context={context} />
    </section>
  )
}
