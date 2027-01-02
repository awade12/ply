import { findStatusMark, projectStatusLabels } from '@tracker/client'
import { projectStatuses } from '@tracker/contract'
import { StatusMark } from '../issue/marks/status-mark.tsx'

export const projectStatusChoices = projectStatuses.map((value) => ({
  value,
  label: projectStatusLabels[value],
  mark: <StatusMark status={findStatusMark(value)} />,
}))
