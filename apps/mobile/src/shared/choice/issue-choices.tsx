import {
  type Cycle,
  type Label,
  type Person,
  priorityLabels,
  statusLabels,
  type Team,
  tagColors,
} from '@tracker/client'
import { issuePriorities, issueStatuses } from '@tracker/contract'
import { View } from 'react-native'
import { Icon } from '../mark/icon.tsx'
import { PriorityMark, StatusMark } from '../mark/issue-marks.tsx'
import { Avatar } from '../mark/who/avatar.tsx'
import { TeamArt } from '../mark/who/team-art.tsx'

export const statusChoices = issueStatuses.map((value) => ({
  value,
  label: statusLabels[value],
  mark: <StatusMark status={value} size="size-5.5" />,
}))

export const priorityChoices = issuePriorities.map((value) => ({
  value,
  label: priorityLabels[value],
  mark: <PriorityMark priority={value} className="size-5.5" />,
}))

export const chooseTeam = (teams: Team[]) =>
  teams.map(({ id, name, place }) => ({
    value: id,
    label: name,
    mark: <TeamArt place={place} className="size-7" />,
  }))

export const chooseCycle = ({ id, number }: Cycle) => [
  {
    value: id,
    label: `Cycle ${number}`,
    mark: <Icon name="cycle" className="size-5.5 text-ink" />,
  },
  { value: null, label: 'No cycle', mark: <Icon name="cycle" className="size-5.5 text-quiet" /> },
]

export const choosePerson = (people: Person[], nobody = 'No one yet') => [
  { value: null, label: nobody, mark: <Avatar size="small" /> },
  ...people.map((person) => ({
    value: person.id,
    label: person.name,
    mark: <Avatar person={person} size="small" />,
  })),
]

export const chooseLabel = (labels: Label[]) =>
  labels.map(({ id, name, color }) => ({
    value: id,
    label: name,
    mark: <View className={`size-3 rounded-full ${tagColors[color]}`} />,
  }))
