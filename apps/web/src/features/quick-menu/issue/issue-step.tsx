import { useState } from 'react'
import type { Issue } from '../../issue/data/issue-queries.ts'
import { startsEveryWord } from '../list/match-text.tsx'
import { MenuList } from '../list/menu-list.tsx'
import type { IssuePlace, IssueStepName, Menu } from '../menu-context.ts'
import { DueStep, StatusStep } from './choice-steps.tsx'
import { LabelStep } from './label-step.tsx'
import { ParentStep } from './link/parent-step.tsx'
import { WaitStep } from './link/wait-step.tsx'
import { PassStep } from './pass-step.tsx'
import { useIssueActions, usePlacedIssue } from './use-issue-actions.tsx'

export type IssueStepProps = { menu: Menu; issue: Issue }

const steps = {
  actions: ActionStep,
  pass: PassStep,
  status: StatusStep,
  due: DueStep,
  labels: LabelStep,
  parent: ParentStep,
  wait: WaitStep,
}

type PlacedStepProps = { menu: Menu; name: IssueStepName; place: IssuePlace }

export function IssueStep({ menu, name, place }: PlacedStepProps) {
  const issue = usePlacedIssue(place)
  const Step = steps[name]
  return issue ? <Step menu={menu} issue={issue} /> : <div className="h-40" />
}

function ActionStep({ menu, issue }: IssueStepProps) {
  const [words, setWords] = useState('')
  const { title, rows } = useIssueActions(menu, issue)
  const shown = rows.filter(({ name }) => startsEveryWord(name, words))
  return (
    <MenuList
      menu={menu}
      label="Actions for this issue"
      placeholder="What do you want to do?"
      words={words}
      onWords={setWords}
      groups={[{ title, rows: shown }]}
      message={shown.length === 0 ? 'No action has that name.' : undefined}
      hints={['Enter to choose', 'Esc to go back']}
    />
  )
}
