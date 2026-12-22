import { projectColors } from '@tracker/contract'
import { type FormEvent, useRef, useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { PopoverWindow } from '../../../shared/window/popover-window.tsx'
import { LabelEditor } from '../../issue/label/label-editor.tsx'
import { LabelMark } from '../../issue/label/label-mark.tsx'
import { useCreateLabel } from '../../issue/label/label-queries.ts'
import type { Label, Workspace } from '../../team/workspace-queries.ts'
import { SettingsPage } from '../settings-page.tsx'

export function LabelsPage({ workspace }: { workspace: Workspace }) {
  const { labels } = workspace
  const [name, setName] = useState('')
  const create = useCreateLabel(workspace.id, () => setName(''))
  const unused = projectColors.find((option) => labels.every(({ color }) => color !== option))
  const color = unused ?? 'pink'

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() && !create.isPending) create.mutate({ name, color })
  }

  return (
    <SettingsPage
      title="Labels"
      intro="Shared by every team. Click one to rename it or change its color."
      error={create.error}
    >
      <ul className="-mx-2.5 grid gap-0.5 @2xl:grid-cols-2 @2xl:gap-x-3">
        {labels.map((label) => (
          <li key={label.id}>
            <LabelRow label={label} />
          </li>
        ))}
        <li>
          <form onSubmit={submit} className="flex h-10 items-center gap-2.5 px-2.5">
            {name ? <LabelMark color={color} /> : <Icon name="plus" className="text-ink-muted" />}
            <input
              aria-label="New label"
              placeholder="New label"
              value={name}
              maxLength={40}
              onChange={(event) => setName(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:font-normal placeholder:text-ink-muted"
            />
            {name.trim() && (
              <Button type="submit" disabled={create.isPending}>
                Add
              </Button>
            )}
          </form>
        </li>
      </ul>
    </SettingsPage>
  )
}

function LabelRow({ label }: { label: Label }) {
  const field = useRef<HTMLInputElement>(null)
  return (
    <PopoverWindow
      label={`Edit ${label.name}`}
      firstField={field}
      className="w-59"
      trigger={
        <button
          type="button"
          className="flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors hover:bg-selected data-popup-open:bg-selected"
        >
          <LabelMark color={label.color} />
          <span className="min-w-0 truncate">{label.name}</span>
        </button>
      }
    >
      {(close) => <LabelEditor label={label} field={field} onClose={close} onDeleted={close} />}
    </PopoverWindow>
  )
}
