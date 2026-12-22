import { type FormEvent, type ReactNode, type RefObject, useEffect, useState } from 'react'
import { Button } from '../../../../shared/ui/button.tsx'

type NameFormProps = {
  field: RefObject<HTMLInputElement | null>
  startName: string
  error: Error | null
  isBusy: boolean
  onSave: (name: string) => void
  children?: ReactNode
}

export function NameForm(props: NameFormProps) {
  const { field, startName, error, isBusy, onSave, children } = props
  const [name, setName] = useState(startName)
  useEffect(() => field.current?.select(), [field])

  function submit(event: FormEvent) {
    event.preventDefault()
    if (name.trim() && !isBusy) onSave(name)
  }

  return (
    <form onSubmit={submit}>
      <input
        ref={field}
        aria-label="View name"
        placeholder="Name this view"
        value={name}
        maxLength={60}
        required
        onChange={(event) => setName(event.target.value)}
        className="h-9 w-full bg-transparent px-2.5 outline-none placeholder:font-normal placeholder:text-ink-muted"
      />
      {error && (
        <p role="alert" className="px-2.5 py-1 text-danger">
          {error.message}
        </p>
      )}
      <div className="mt-1 flex">
        {children}
        <Button type="submit" className="ml-auto" disabled={isBusy}>
          Save
        </Button>
      </div>
    </form>
  )
}
