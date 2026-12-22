import { type ProjectColor, projectColors, type UpdateProjectInput } from '@tracker/contract'
import { countDaysUntil, formatDay, readDay } from '../../../shared/date/days.ts'
import { PanelButton } from '../../../shared/panel/panel-row.tsx'
import { PanelSection } from '../../../shared/panel/panel-section.tsx'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { ChoiceMenu } from '../../../shared/ui/choice-menu.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { describeDistance } from '../../issue/due/describe-due.ts'
import { DueMenu } from '../../issue/due/due-menu.tsx'
import type { Person } from '../../team/workspace-queries.ts'
import { projectStatusChoices } from '../project-choices.tsx'
import { ProjectMark } from '../project-tag.tsx'
import type { Project } from '../projects-query.ts'

const colorNames: Record<ProjectColor, string> = {
  pink: 'Pink',
  coral: 'Coral',
  amber: 'Amber',
  teal: 'Teal',
  blue: 'Blue',
  violet: 'Violet',
}

const colorChoices = projectColors.map((value) => ({
  value,
  label: colorNames[value],
  mark: <ProjectMark color={value} />,
}))

type ProjectPropertiesProps = {
  project: Project
  people: Person[]
  onChange: (input: UpdateProjectInput) => void
}

export function ProjectProperties({ project, people, onChange }: ProjectPropertiesProps) {
  const status = projectStatusChoices.find(({ value }) => value === project.status)
  const isLate = project.dueOn !== null && countDaysUntil(project.dueOn) < 0
  const lead = people.find(({ id }) => id === project.leadId)
  const leadChoices = [
    ...people
      .filter(({ isAgent }) => !isAgent)
      .map((person) => ({
        value: person.id as string | null,
        label: person.name,
        mark: <Avatar person={person} />,
      })),
    { value: null, label: 'No lead', mark: <Avatar /> },
  ]
  return (
    <PanelSection title="About this project">
      <ChoiceMenu
        selected={project.status}
        choices={projectStatusChoices}
        onChoose={(value) => onChange({ status: value })}
        trigger={
          <PanelButton label="Status" mark={status?.mark}>
            {status?.label}
          </PanelButton>
        }
      />
      <ChoiceMenu
        selected={project.leadId}
        choices={leadChoices}
        onChoose={(leadId) => onChange({ leadId })}
        trigger={
          <PanelButton label="Lead" mark={<Avatar person={lead} />}>
            {lead?.name ?? 'No lead'}
          </PanelButton>
        }
      />
      <DueMenu
        value={project.dueOn}
        onChange={(dueOn) => onChange({ dueOn })}
        trigger={
          <PanelButton label="Due" mark={<Icon name="calendar" className="text-ink-soft" />}>
            {project.dueOn ? formatDay(readDay(project.dueOn)) : 'No date'}
            {project.dueOn && project.status !== 'done' && (
              <span className={`ml-2 font-normal ${isLate ? 'text-urgent' : 'text-ink-muted'}`}>
                {describeDistance(project.dueOn)}
              </span>
            )}
          </PanelButton>
        }
      />
      <ChoiceMenu
        selected={project.color}
        choices={colorChoices}
        onChoose={(color) => onChange({ color })}
        trigger={
          <PanelButton label="Color" mark={<ProjectMark color={project.color} />}>
            {colorNames[project.color]}
          </PanelButton>
        }
      />
    </PanelSection>
  )
}
