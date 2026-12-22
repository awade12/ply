import { type FormEvent, type RefObject, useEffect, useRef, useState } from 'react'
import { ColorPicker } from '../../../shared/color/color-picker.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { Label } from '../../team/workspace-queries.ts'
import { LabelMark } from './label-mark.tsx'
import { useDeleteLabel, useUpdateLabel } from './label-queries.ts'

type LabelEditorProps = {
  label: Label
  field?: RefObject<HTMLInputElement | null>
  onClose: () => void
  onDeleted: () => void
}

export function LabelEditor({ label, field, onClose, onDeleted }: LabelEditorProps) {
  const ownField = useRef<HTMLInputElement>(null)
  const nameField = field ?? ownField
  const [name, setName] = useState(label.name)
  const [color, setColor] = useState(label.color)
  const [isDeleting, setIsDeleting] = useState(false)
  const update = useUpdateLabel(label.id, onClose)
  const remove = useDeleteLabel(label.id, onDeleted)
  const isBusy = update.isPending || remove.isPending
  const error = update.error ?? remove.error

  useEffect(() => nameField.current?.select(), [nameField])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() && !isBusy) update.mutate({ name, color })
  }

  return (
    <form onSubmit={submit}>
      <div className="flex h-9 items-center gap-1">
        <Button look="bare" size="icon" aria-label="Back to labels" onClick={onClose}>
          <Icon name="back" />
        </Button>
        <input
          ref={nameField}
          aria-label="Label name"
          value={name}
          maxLength={40}
          required
          onChange={(event) => setName(event.target.value)}
          className="min-w-0 flex-1 bg-transparent outline-none"
        />
      </div>
      <div className="px-1 py-1">
        <ColorPicker
          value={color}
          onChange={setColor}
          renderMark={(option) => <LabelMark color={option} />}
        />
      </div>
      {error && (
        <p role="alert" className="px-2 py-1 text-danger">
          {error.message}
        </p>
      )}
      {isDeleting && (
        <p className="px-2 py-1 font-normal text-ink-soft">
          This takes “{label.name}” off every issue. You can’t undo it.
        </p>
      )}
      <div className="mt-1 flex justify-between">
        {isDeleting ? (
          <>
            <Button look="bare" onClick={() => setIsDeleting(false)}>
              Keep it
            </Button>
            <Button className="text-danger!" disabled={isBusy} onClick={() => remove.mutate()}>
              Delete label
            </Button>
          </>
        ) : (
          <>
            <Button look="bare" onClick={() => setIsDeleting(true)}>
              Delete
            </Button>
            <Button type="submit" disabled={isBusy}>
              Save
            </Button>
          </>
        )}
      </div>
    </form>
  )
}
