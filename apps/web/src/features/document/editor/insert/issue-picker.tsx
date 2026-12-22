import { useQuery } from '@tanstack/react-query'
import { type RefObject, useId, useState } from 'react'
import { useHighlight } from '../../../../shared/list/use-highlight.ts'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { findTeamOf, type IssueContext } from '../../../issue/data/issue-context.ts'
import { projectIssuesQuery } from '../../../issue/data/issue-queries.ts'
import { IssueFacts } from '../blocks/issue-facts.tsx'

const maxShown = 8

type IssuePickerProps = {
  projectId: string
  context: IssueContext
  searchField: RefObject<HTMLInputElement | null>
  onChoose: (issueId: string) => void
  onCreate: (title: string) => void
}

export function IssuePicker(props: IssuePickerProps) {
  const { projectId, context, searchField, onChoose, onCreate } = props
  const { data: issues } = useQuery(projectIssuesQuery(projectId))
  const [words, setWords] = useState('')
  const listId = useId()
  const search = words.trim().toLowerCase()
  const shown = (issues ?? [])
    .filter((issue) =>
      `${findTeamOf(context, issue).code}-${issue.number} ${issue.title}`
        .toLowerCase()
        .includes(search),
    )
    .slice(0, maxShown)

  const choose = (index: number) => {
    const issue = shown[index]
    if (issue) onChoose(issue.id)
    else onCreate(words.trim())
  }
  const { active, activeRow, setIndex, handleKey } = useHighlight(shown.length + 1, choose)
  const readRow = (index: number) => ({
    id: `${listId}-${index}`,
    ref: index === active ? activeRow : undefined,
    type: 'button' as const,
    role: 'option',
    tabIndex: -1,
    'aria-selected': index === active,
    onMouseMove: () => setIndex(index),
    onClick: () => choose(index),
    className: `flex h-10 w-full items-center gap-2.5 rounded-[7px] px-2.5 text-left ${index === active ? 'bg-chip' : ''}`,
  })

  return (
    <>
      <div className="flex h-11.5 items-center gap-2.5 px-4 text-ink-soft">
        <Icon name="search" />
        <input
          ref={searchField}
          role="combobox"
          aria-label="Find an issue in this project"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={`${listId}-${active}`}
          placeholder="Find an issue in this project"
          value={words}
          onChange={(event) => {
            setWords(event.target.value)
            setIndex(0)
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.key === 'Tab') return
            if (handleKey(event)) event.preventDefault()
          }}
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
        />
      </div>
      <div
        id={listId}
        role="listbox"
        aria-label="Issues"
        className="relative max-h-80 overflow-y-auto p-1.5"
      >
        {shown.map((issue, index) => (
          <button key={issue.id} {...readRow(index)}>
            <IssueFacts issue={issue} context={context} />
          </button>
        ))}
        <button {...readRow(shown.length)}>
          <Icon name="plus" className="text-ink-soft" />
          <span className="min-w-0 truncate">
            {words.trim() ? `Make a new issue called “${words.trim()}”` : 'Make a new issue'}
          </span>
        </button>
      </div>
    </>
  )
}
