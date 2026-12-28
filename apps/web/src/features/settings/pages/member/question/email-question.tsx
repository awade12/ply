import { type FormEvent, useState } from 'react'
import { Button } from '../../../../../shared/ui/button.tsx'
import { useMemberEmail } from '../member-queries.ts'

type EmailQuestionProps = {
  person: { id: string; name: string }
  organizationId: string
  onClose: () => void
}

const focusField = (field: HTMLInputElement | null) => field?.focus()

export function EmailQuestion({ person, organizationId, onClose }: EmailQuestionProps) {
  const [email, setEmail] = useState('')
  const change = useMemberEmail(organizationId)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!change.isPending) change.mutate({ userId: person.id, email })
  }

  if (change.data) {
    return (
      <div className="mb-3 pl-11.5">
        <p role="status" className="leading-5 font-normal wrap-anywhere text-ink-soft">
          {change.data.isEmailed
            ? `We sent a link to ${change.variables.email}. Their email changes when ${person.name} opens it.`
            : "Email isn't set up here, so the link to confirm is in the server log."}
        </p>
        <Button className="mt-2" onClick={onClose}>
          Done
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="mb-3 pl-11.5">
      <input
        ref={focusField}
        type="email"
        aria-label={`New email for ${person.name}`}
        placeholder="New email"
        autoComplete="off"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
        }}
        required
        className="w-full bg-transparent text-sm leading-6 font-normal text-ink outline-none placeholder:text-ink-muted"
      />
      {change.error && (
        <p role="alert" className="py-1 text-danger">
          {change.error.message}
        </p>
      )}
      <div className="mt-2 flex gap-2">
        <Button type="submit" look="main" disabled={!email.trim() || change.isPending}>
          Send link
        </Button>
        <Button look="bare" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
