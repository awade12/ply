import { type RefObject, useId, useRef, useState } from 'react'
import { useHighlight } from '../../../shared/list/use-highlight.ts'
import { Icon } from '../../../shared/ui/icon.tsx'
import { DialogWindow } from '../../../shared/window/dialog-window.tsx'
import { IssueFacts } from '../../document/editor/blocks/issue-facts.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { useIssueChoices } from './use-issue-choices.ts'

type ExtraRow = { id: string; title: string; act: () => void }

type IssueListProps = {
  teamId: string
  context: IssueContext
  extraRows?: ExtraRow[]
  staysOpen?: boolean
  canChoose: (issue: Issue) => boolean
  onChoose: (issue: Issue) => void
  onClose: () => void
}

type IssuePickerProps = IssueListProps & { title: string; isOpen: boolean }

export function IssuePicker({ title, isOpen, ...list }: IssuePickerProps) {
  const searchField = useRef<HTMLInputElement>(null)
  return (
    <DialogWindow title={title} isOpen={isOpen} onClose={list.onClose} firstField={searchField}>
      <IssueList {...list} searchField={searchField} />
    </DialogWindow>
  )
}

function IssueList({
  teamId,
  context,
  extraRows = [],
  staysOpen = false,
  canChoose,
  onChoose,
  onClose,
  searchField,
}: IssueListProps & { searchField: RefObject<HTMLInputElement | null> }) {
  const [words, setWords] = useState('')
  const listId = useId()
  const choices = useIssueChoices(teamId, context, words, canChoose)
  const shown = choices ?? []
  const extras = words.trim() ? [] : extraRows
  const first = extras.length

  const choose = (index: number) => {
    const issue = shown[index - first]
    const extra = extras[index]
    if (!issue && !extra) return
    if (!staysOpen) onClose()
    if (issue) onChoose(issue)
    else extra?.act()
  }
  const { active, activeRow, setIndex, handleKey } = useHighlight(shown.length + first, choose)
  const readRow = (index: number) => ({
    id: `${listId}-${index}`,
    ref: index === active ? activeRow : undefined,
    type: 'button' as const,
    role: 'option',
    tabIndex: -1,
    'aria-selected': index === active,
    onMouseMove: () => setIndex(index),
    onClick: () => choose(index),
    className: `flex h-10 w-full items-center gap-2.5 rounded-[8px] px-4 text-left ${index === active ? 'bg-chip' : ''}`,
  })

  return (
    <>
      <input
        ref={searchField}
        role="combobox"
        aria-label="Find an issue"
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={`${listId}-${active}`}
        placeholder="Find an issue"
        value={words}
        onChange={(event) => {
          setWords(event.target.value)
          setIndex(0)
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.key === 'Tab') return
          if (handleKey(event)) event.preventDefault()
        }}
        className="w-full bg-transparent px-6 pb-3 text-[15px] outline-none placeholder:font-normal placeholder:text-ink-muted"
      />
      <div
        id={listId}
        role="listbox"
        aria-label="Issues"
        className="relative max-h-[50vh] scroll-fade overflow-y-auto p-2 pt-0"
      >
        {extras.map(({ id, title }, index) => (
          <button key={id} {...readRow(index)}>
            <Icon name="close" className="shrink-0 text-ink-muted" />
            <span className="truncate">{title}</span>
          </button>
        ))}
        {shown.map((issue, index) => (
          <button key={issue.id} {...readRow(index + first)}>
            <IssueFacts issue={issue} context={context} />
          </button>
        ))}
        {choices?.length === 0 && (
          <p className="px-4 py-5 font-normal text-ink-muted">No issue matches that.</p>
        )}
      </div>
    </>
  )
}
