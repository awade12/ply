import { type FormEvent, type RefObject, useState } from 'react'
import { CopyText } from '../../../shared/text/copy-text.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { useKeyChanges } from './key-queries.ts'

type AddKeyProps = {
  nameField: RefObject<HTMLInputElement | null>
  organizationId: string
  onClose: () => void
}

export function AddKey({ nameField, organizationId, onClose }: AddKeyProps) {
  const [name, setName] = useState('')
  const { add } = useKeyChanges(organizationId)
  const isReady = Boolean(name.trim()) && !add.isPending

  function submit(event: FormEvent) {
    event.preventDefault()
    if (isReady) add.mutate({ name })
  }

  if (add.data) return <NewKey accessKey={add.data.key} onClose={onClose} />

  return (
    <form onSubmit={submit} className="px-6 pt-2 pb-5">
      <input
        ref={nameField}
        aria-label="Name"
        placeholder="What is it for? Like Backup script"
        value={name}
        maxLength={40}
        onChange={(event) => setName(event.target.value)}
        className="w-full bg-transparent text-xl leading-8 font-semibold outline-none placeholder:font-normal placeholder:text-ink-muted"
      />
      <p className="mt-1 text-[15px] leading-6 font-normal text-ink-soft">
        It works as you, in this workspace only. Activity shows this name.
      </p>
      {add.error && (
        <p role="alert" className="mt-3 text-danger">
          {add.error.message}
        </p>
      )}
      <div className="mt-6 flex justify-end">
        <Button type="submit" look="main" disabled={!isReady}>
          Create key
        </Button>
      </div>
    </form>
  )
}

function NewKey({ accessKey, onClose }: { accessKey: string; onClose: () => void }) {
  const example = `curl ${window.location.origin}/api/v1/teams -H "Authorization: Bearer ${accessKey}"`
  return (
    <div className="px-6 pt-1 pb-5">
      <p className="leading-5 font-normal text-ink-soft">
        Copy it now. For safety, the key is only shown this once. Anyone who has it can work as you.
      </p>
      <div className="mt-5 flex flex-col gap-5">
        <CopyText label="Your key" hint="Sent as a Bearer token" text={accessKey} />
        <CopyText label="Try it" hint="Run this in a terminal to list your teams" text={example} />
      </div>
      <div className="mt-6 flex justify-end">
        <Button look="main" onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  )
}
