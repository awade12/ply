// What is set in the hidden rows is named next to More, so nothing important goes missing.
import { useId, useState } from 'react'
import { Fold } from '../../../../shared/motion/fold.tsx'
import { PanelButton } from '../../../../shared/panel/panel-row.tsx'
import { ChoiceMenu } from '../../../../shared/ui/choice-menu.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { chooseCycle } from '../../../cycle/cycle-choices.tsx'
import { useOpenCycle } from '../../../cycle/cycles-query.ts'
import { useProjectChoices } from '../../../project/project-tag.tsx'
import type { IssueContext } from '../../data/issue-context.ts'
import type { Issue } from '../../data/issue-queries.ts'
import { useChangeIssue } from '../../data/use-change-issue.ts'
import { describeRhythm } from '../../repeat/describe-repeat.ts'
import { RepeatRow } from '../../repeat/repeat-row.tsx'
import { ParentRow } from '../../sub-issue/parent/parent-row.tsx'
import { describeBlockers, isWaiting } from '../../wait/use-waits.ts'
import { WaitRow } from '../../wait/wait-row.tsx'

const storageKey = 'more-properties'

export function MoreProperties({ issue, context }: { issue: Issue; context: IssueContext }) {
  const id = useId()
  const [isOpen, setIsOpen] = useState(() => localStorage.getItem(storageKey) === 'shown')
  const change = useChangeIssue()
  const projectChoices = useProjectChoices(context.workspace)
  const openCycle = useOpenCycle(issue.teamId)
  const cycleChoices = openCycle ? chooseCycle(openCycle) : []
  const project = projectChoices.find(({ value }) => value === issue.projectId)
  const cycle = cycleChoices.find(({ value }) => value === issue.cycleId)
  const set = [
    issue.repeat && describeRhythm(issue.repeat.every),
    issue.projectId && project?.label,
    issue.cycleId && cycle?.label,
    issue.parentTitle,
    isWaiting(issue) && `After ${describeBlockers(issue)}`,
  ]

  function toggle() {
    setIsOpen(!isOpen)
    localStorage.setItem(storageKey, isOpen ? 'hidden' : 'shown')
  }

  return (
    <>
      <PanelButton
        label={isOpen ? 'Less' : 'More'}
        aria-expanded={isOpen}
        aria-controls={id}
        mark={
          <Icon
            name="next"
            className={`text-ink-muted transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-90' : ''}`}
          />
        }
        onClick={toggle}
      >
        <span className="font-normal text-ink-muted">
          {!isOpen && set.filter(Boolean).join(', ')}
        </span>
      </PanelButton>
      <Fold id={id} isOpen={isOpen}>
        <div className="flex flex-col gap-0.5">
          <RepeatRow issue={issue} context={context} />
          {projectChoices.length > 1 && (
            <ChoiceMenu
              selected={issue.projectId}
              choices={projectChoices}
              onChoose={(projectId) => change.mutate({ issueId: issue.id, change: { projectId } })}
              trigger={
                <PanelButton label="Project" mark={project?.mark}>
                  {project?.label}
                </PanelButton>
              }
            />
          )}
          {openCycle && (
            <ChoiceMenu
              selected={issue.cycleId}
              choices={cycleChoices}
              onChoose={(cycleId) => change.mutate({ issueId: issue.id, change: { cycleId } })}
              trigger={
                <PanelButton label="Cycle" mark={cycle?.mark ?? <Icon name="cycle" />}>
                  {cycle?.label ?? 'Finished cycle'}
                </PanelButton>
              }
            />
          )}
          {issue.subIssueCounts.issueCount === 0 && <ParentRow issue={issue} context={context} />}
          <WaitRow issue={issue} context={context} />
        </div>
      </Fold>
    </>
  )
}
