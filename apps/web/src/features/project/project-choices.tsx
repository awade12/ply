import type { ProjectStatus } from '@tracker/contract'
import { projectStatuses } from '@tracker/contract'
import { StatusMark } from '../issue/marks/status-mark.tsx'

export const projectStatusLabels: Record<ProjectStatus, string> = {
  planned: 'Planned',
  'in-progress': 'In Progress',
  done: 'Done',
}

export const projectStatusChoices = projectStatuses.map((value) => ({
  value,
  label: projectStatusLabels[value],
  mark: <StatusMark status={value === 'planned' ? 'todo' : value} />,
}))
