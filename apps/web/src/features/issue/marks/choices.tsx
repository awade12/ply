import { priorityLabels, statusLabels } from '@tracker/client'
import { issuePriorities, issueStatuses } from '@tracker/contract'
import { PriorityMark } from './priority-mark.tsx'
import { StatusMark } from './status-mark.tsx'

export const statusChoices = issueStatuses.map((value) => ({
  value,
  label: statusLabels[value],
  mark: <StatusMark status={value} />,
}))

export const priorityChoices = issuePriorities.map((value) => ({
  value,
  label: priorityLabels[value],
  mark: <PriorityMark priority={value} />,
}))
