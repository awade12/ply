import { type RefObject, useRef } from 'react'
import { Button } from '../../../../shared/ui/button.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { PopoverWindow } from '../../../../shared/window/popover-window.tsx'
import type { SavedView } from '../../../team/workspace-queries.ts'
import { NameForm } from './name-form.tsx'
import { useDeleteView, useUpdateView } from './view-queries.ts'

export function ViewTitle({ view, onDeleted }: { view: SavedView; onDeleted: () => void }) {
  const field = useRef<HTMLInputElement>(null)
  return (
    <>
      <h1 className="truncate">{view.name}</h1>
      <PopoverWindow
        label="Edit view"
        firstField={field}
        className="w-72"
        trigger={
          <Button look="bare" size="icon" aria-label="Edit view" title="Rename or delete view">
            <Icon name="edit" />
          </Button>
        }
      >
        {(close) => <ViewEditor view={view} field={field} onClose={close} onDeleted={onDeleted} />}
      </PopoverWindow>
    </>
  )
}

type ViewEditorProps = {
  view: SavedView
  field: RefObject<HTMLInputElement | null>
  onClose: () => void
  onDeleted: () => void
}

function ViewEditor({ view, field, onClose, onDeleted }: ViewEditorProps) {
  const update = useUpdateView(view.id, onClose)
  const remove = useDeleteView(view.id, onDeleted)
  return (
    <NameForm
      field={field}
      startName={view.name}
      error={update.error ?? remove.error}
      isBusy={update.isPending || remove.isPending}
      onSave={(name) => update.mutate({ name })}
    >
      <Button look="bare" disabled={remove.isPending} onClick={() => remove.mutate()}>
        Delete view
      </Button>
    </NameForm>
  )
}
