import { Menu } from '@base-ui/react/menu'
import type { ChangeIssuesInput } from '@tracker/contract'
import { type ReactNode, useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon, type IconName } from '../../../shared/ui/icon.tsx'
import { MenuPopup, menuRow } from '../../../shared/window/menu-popup.tsx'
import { chooseCycle } from '../../cycle/cycle-choices.tsx'
import { useOpenCycle } from '../../cycle/cycles-query.ts'
import { useProjectChoices } from '../../project/project-tag.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { statusChoices } from '../marks/choices.tsx'
import { ParentDialog } from '../sub-issue/parent/parent-dialog.tsx'

type Change = ChangeIssuesInput['change']
type Choice = { value: string | null; label: string; mark: ReactNode; change: Change }

type MoveMenuProps = {
  issues: Issue[]
  context: IssueContext
  onChange: (change: Change) => void
}

export function MoveMenu({ issues, context, onChange }: MoveMenuProps) {
  const [isChoosingParent, setIsChoosingParent] = useState(false)
  const teamId = issues[0]?.teamId ?? ''
  const openCycle = useOpenCycle(teamId)
  const projects = useProjectChoices(context.workspace)
  const isOneTeam = issues.every((issue) => issue.teamId === teamId)
  const canNest = isOneTeam && issues.every((issue) => issue.subIssueCounts.issueCount === 0)

  return (
    <>
      <Menu.Root>
        <Menu.Trigger render={<Button look="bare">Move</Button>} />
        <MenuPopup>
          <ChoiceList
            name="Status"
            icon="issues"
            choices={statusChoices.map((choice) => ({
              ...choice,
              change: { status: choice.value },
            }))}
            onChange={onChange}
          />
          {projects.length > 1 && (
            <ChoiceList
              name="Project"
              icon="project"
              choices={projects.map((choice) => ({
                ...choice,
                change: { projectId: choice.value },
              }))}
              onChange={onChange}
            />
          )}
          {isOneTeam && openCycle && (
            <ChoiceList
              name="Cycle"
              icon="cycle"
              choices={chooseCycle(openCycle).map((choice) => ({
                ...choice,
                change: { cycleId: choice.value },
              }))}
              onChange={onChange}
            />
          )}
          {canNest && (
            <Menu.Item onClick={() => setIsChoosingParent(true)} className={menuRow}>
              <Icon name="under" className="text-ink-muted" />
              Under an issue
            </Menu.Item>
          )}
        </MenuPopup>
      </Menu.Root>
      <ParentDialog
        issues={issues}
        context={context}
        isOpen={isChoosingParent}
        onClose={() => setIsChoosingParent(false)}
        onChoose={(parentId) => onChange({ parentId })}
      />
    </>
  )
}

type ChoiceListProps = {
  name: string
  icon: IconName
  choices: Choice[]
  onChange: (change: Change) => void
}

function ChoiceList({ name, icon, choices, onChange }: ChoiceListProps) {
  return (
    <Menu.SubmenuRoot>
      <Menu.SubmenuTrigger className={menuRow}>
        <Icon name={icon} className="text-ink-muted" />
        {name}
        <Icon name="next" className="ml-auto text-ink-muted" />
      </Menu.SubmenuTrigger>
      <MenuPopup>
        {choices.map(({ value, label, mark, change }) => (
          <Menu.Item key={value} onClick={() => onChange(change)} className={menuRow}>
            {mark}
            <span className="max-w-60 truncate">{label}</span>
          </Menu.Item>
        ))}
      </MenuPopup>
    </Menu.SubmenuRoot>
  )
}
