import { type FormEvent, type RefObject, useRef, useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { PopoverWindow } from '../../shared/window/popover-window.tsx'
import type { Issue } from '../issue/data/issue-queries.ts'
import { useSaveAsTemplate } from './template-queries.ts'

export function SaveTemplate({ issue }: { issue: Issue }) {
  const nameField = useRef<HTMLInputElement>(null)
  return (
    <PopoverWindow
      label="Save as template"
      firstField={nameField}
      className="w-72"
      trigger={
        <Button look="bare" size="icon" aria-label="Save as template" title="Save as template">
          <Icon name="template" />
        </Button>
      }
    >
      {() => <SaveForm issue={issue} nameField={nameField} />}
    </PopoverWindow>
  )
}

type SaveFormProps = { issue: Issue; nameField: RefObject<HTMLInputElement | null> }

function SaveForm({ issue, nameField }: SaveFormProps) {
  const [name, setName] = useState(issue.title.slice(0, 80))
  const save = useSaveAsTemplate(issue.id)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() && !save.isPending) save.mutate(name)
  }

  if (save.isSuccess) {
    return (
      <p role="status" className="px-2.5 py-2 font-normal text-ink-soft">
        <span className="font-medium text-ink">Saved.</span> Choose it as the template when you make
        a new issue.
      </p>
    )
  }
  return (
    <form onSubmit={submit}>
      <input
        ref={nameField}
        aria-label="Template name"
        placeholder="Template name"
        value={name}
        maxLength={80}
        required
        onChange={(event) => setName(event.target.value)}
        className="h-9 w-full bg-transparent px-2.5 outline-none placeholder:font-normal placeholder:text-ink-muted"
      />
      <p className="px-2.5 pb-2 font-normal text-ink-muted">
        Keeps the text, labels, people and sub-issues.
      </p>
      {save.error && (
        <p role="alert" className="px-2.5 pb-2 text-danger">
          {save.error.message}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending}>
          Save as template
        </Button>
      </div>
    </form>
  )
}
