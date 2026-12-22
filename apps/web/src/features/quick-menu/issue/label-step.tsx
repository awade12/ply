import { projectColors } from '@tracker/contract'
import { useState } from 'react'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useChangeIssue } from '../../issue/data/use-change-issue.ts'
import { LabelMark } from '../../issue/label/label-mark.tsx'
import { useCreateLabel } from '../../issue/label/label-queries.ts'
import { MenuList } from '../list/menu-list.tsx'
import type { MenuRow } from '../list/menu-row.tsx'
import type { IssueStepProps } from './issue-step.tsx'

const maxNameLength = 40

export function LabelStep({ menu, issue }: IssueStepProps) {
  const { labels, id: organizationId } = menu.context.workspace
  const [words, setWords] = useState('')
  const change = useChangeIssue()
  const name = words.trim().slice(0, maxNameLength)
  const lowered = name.toLowerCase()
  const color = projectColors.find((option) => labels.every((label) => label.color !== option))

  const save = (labelIds: string[]) => change.mutate({ issueId: issue.id, change: { labelIds } })
  const create = useCreateLabel(organizationId, (labelId) => {
    setWords('')
    save([...issue.labelIds, labelId])
  })

  const rows: MenuRow[] = labels
    .filter((label) => label.name.toLowerCase().includes(lowered))
    .map((label) => {
      const isChosen = issue.labelIds.includes(label.id)
      const others = issue.labelIds.filter((id) => id !== label.id)
      return {
        id: label.id,
        mark: <LabelMark color={label.color} />,
        title: label.name,
        isChosen,
        act: () => save(isChosen ? others : [...others, label.id]),
      }
    })
  if (name && labels.every((label) => label.name.toLowerCase() !== lowered)) {
    rows.push({
      id: 'new-label',
      mark: <Icon name="plus" className="text-ink-muted" />,
      title: `Make “${name}”`,
      act: () => {
        if (!create.isPending) create.mutate({ name, color: color ?? 'pink' })
      },
    })
  }
  return (
    <MenuList
      menu={menu}
      label="Labels"
      placeholder="Find or make a label"
      words={words}
      onWords={setWords}
      groups={[{ rows }]}
      message={
        create.error?.message ??
        (rows.length === 0 ? 'Type a name to make your first label.' : undefined)
      }
      hints={['Enter to add or remove', 'Esc to go back']}
    />
  )
}
