import { type ProjectColor, projectColors } from '@tracker/contract'
import { type RefObject, useId, useState } from 'react'
import { ColorPicker } from '../../../shared/color/color-picker.tsx'
import { useHighlight } from '../../../shared/list/use-highlight.ts'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { LabelEditor } from './label-editor.tsx'
import { LabelMark } from './label-mark.tsx'
import { useCreateLabel } from './label-queries.ts'

type LabelPickerProps = {
  workspace: Workspace
  value: string[]
  searchField: RefObject<HTMLInputElement | null>
  onChange: (labelIds: string[]) => void
}

export function LabelPicker({ workspace, value, searchField, onChange }: LabelPickerProps) {
  const { labels } = workspace
  const [chosen, setChosen] = useState(value)
  const [editedId, setEditedId] = useState<string>()
  const [words, setWords] = useState('')
  const [pickedColor, setPickedColor] = useState<ProjectColor>()
  const unused = projectColors.find((option) => labels.every((label) => label.color !== option))
  const color = pickedColor ?? unused ?? 'pink'
  const listId = useId()
  const name = words.trim()
  const shown = labels.filter((label) => label.name.toLowerCase().includes(name.toLowerCase()))
  const isNew =
    Boolean(name) && !labels.some((label) => label.name.toLowerCase() === name.toLowerCase())

  function save(next: string[]) {
    setChosen(next)
    onChange(next)
  }

  function toggle(labelId: string) {
    const others = chosen.filter((id) => id !== labelId && labels.some((label) => label.id === id))
    save(chosen.includes(labelId) ? others : [...others, labelId])
  }

  function closeEditor() {
    setEditedId(undefined)
    requestAnimationFrame(() => searchField.current?.focus())
  }

  const create = useCreateLabel(workspace.id, (labelId) => {
    setWords('')
    setPickedColor(undefined)
    if (!chosen.includes(labelId)) toggle(labelId)
  })

  function choose(index: number) {
    const label = shown[index]
    if (label) toggle(label.id)
    else if (isNew && !create.isPending) create.mutate({ name, color })
  }

  const { active, activeRow, setIndex, handleKey } = useHighlight(
    shown.length + (isNew ? 1 : 0),
    choose,
  )
  const readRow = (index: number, isChosen: boolean) => ({
    id: `${listId}-${index}`,
    type: 'button' as const,
    role: 'option',
    tabIndex: -1,
    'aria-selected': isChosen,
    onMouseMove: () => setIndex(index),
    onClick: () => choose(index),
    className: `flex h-8 w-full items-center gap-2 rounded-[7px] px-2 text-left ${index === active ? 'bg-chip' : ''}`,
  })

  const edited = labels.find(({ id }) => id === editedId)
  if (edited) {
    return (
      <LabelEditor
        label={edited}
        onClose={closeEditor}
        onDeleted={() => {
          if (chosen.includes(edited.id)) save(chosen.filter((id) => id !== edited.id))
          closeEditor()
        }}
      />
    )
  }

  return (
    <>
      <input
        ref={searchField}
        role="combobox"
        aria-label="Find or make a label"
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={`${listId}-${active}`}
        placeholder="Find or make a label"
        value={words}
        maxLength={40}
        onChange={(event) => {
          setWords(event.target.value)
          setIndex(0)
        }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.key === 'Tab') return
          if (handleKey(event)) event.preventDefault()
        }}
        className="h-9 w-full bg-transparent px-2.5 outline-none placeholder:font-normal placeholder:text-ink-muted"
      />
      <div
        id={listId}
        role="listbox"
        aria-label="Labels"
        aria-multiselectable="true"
        className="relative max-h-64 overflow-y-auto"
      >
        {shown.map((label, index) => (
          <div
            key={label.id}
            ref={index === active ? activeRow : undefined}
            className="group relative"
          >
            <button {...readRow(index, chosen.includes(label.id))}>
              <LabelMark color={label.color} />
              <span className="min-w-0 flex-1 truncate">{label.name}</span>
              {chosen.includes(label.id) && <Icon name="check" className="mr-7" />}
            </button>
            <button
              type="button"
              aria-label={`Edit ${label.name}`}
              title="Edit label"
              onClick={() => setEditedId(label.id)}
              className="absolute top-0.5 right-0.5 grid size-7 place-items-center rounded-[6px] text-ink-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-ink focus-visible:opacity-100 focus-visible:-outline-offset-2 pointer-coarse:opacity-100"
            >
              <Icon name="edit" />
            </button>
          </div>
        ))}
        {isNew && (
          <button {...readRow(shown.length, false)}>
            <LabelMark color={color} />
            <span className="min-w-0 truncate">Make “{name}”</span>
          </button>
        )}
      </div>
      {isNew && (
        <div className="px-1 pt-1 pb-0.5">
          <ColorPicker
            value={color}
            onChange={setPickedColor}
            renderMark={(option) => <LabelMark color={option} />}
          />
        </div>
      )}
      {labels.length === 0 && !name && (
        <p className="px-2.5 pt-0.5 pb-2 font-normal text-ink-muted">
          Type a name to make your first label.
        </p>
      )}
      {create.error && (
        <p role="alert" className="px-2.5 py-1.5 text-danger">
          {create.error.message}
        </p>
      )}
    </>
  )
}
