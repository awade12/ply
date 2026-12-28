import type { ReactNode } from 'react'
import { Avatar } from '../../../../shared/ui/avatar.tsx'
import { Icon, type IconName } from '../../../../shared/ui/icon.tsx'
import { listHolders } from '../../../person/describe-person.ts'
import { ProjectMark, useProjectChoices } from '../../../project/project-tag.tsx'
import type { IssueContext } from '../../data/issue-context.ts'
import { LabelMark } from '../../label/label-mark.tsx'
import { type FilterKey, nobody } from '../view-search.ts'

type FilterChoice = { value: string; label: string; mark: ReactNode }

type Filter = {
  key: FilterKey
  name: string
  icon: IconName
  choices: FilterChoice[]
  unknown: Omit<FilterChoice, 'value'>
}

const calendar = <Icon name="calendar" className="text-ink-muted" />

export function useFilters({ workspace, userId }: IssueContext): Filter[] {
  const { people, labels } = workspace
  const projects = useProjectChoices(workspace)
  return [
    {
      key: 'holder',
      name: 'Whose move',
      icon: 'arrow',
      unknown: { label: 'Someone else', mark: <Avatar /> },
      choices: [
        ...listHolders(people, []).map((person) => ({
          value: person.id,
          label: person.id === userId ? 'You' : person.name,
          mark: <Avatar person={person} />,
        })),
        { value: nobody, label: 'No one yet', mark: <Avatar /> },
      ],
    },
    {
      key: 'project',
      name: 'Project',
      icon: 'project',
      unknown: { label: 'Another project', mark: <ProjectMark /> },
      choices: projects.map((choice) => ({ ...choice, value: choice.value ?? nobody })),
    },
    {
      key: 'label',
      name: 'Label',
      icon: 'label',
      unknown: { label: 'Another label', mark: <LabelMark /> },
      choices: [
        ...labels.map(({ id, name, color }) => ({
          value: id,
          label: name,
          mark: <LabelMark color={color} />,
        })),
        { value: nobody, label: 'No label', mark: <LabelMark /> },
      ],
    },
    {
      key: 'due',
      name: 'Due',
      icon: 'calendar',
      unknown: { label: 'Any date', mark: calendar },
      choices: [
        { value: 'late', label: 'Late', mark: calendar },
        { value: 'soon', label: 'Next 7 days', mark: calendar },
        { value: nobody, label: 'No date', mark: calendar },
      ],
    },
  ]
}
