import type { MemberRole } from '@tracker/contract'
import { type FormEvent, type RefObject, useRef, useState } from 'react'
import { CopyText } from '../../../../shared/text/copy-text.tsx'
import { Button } from '../../../../shared/ui/button.tsx'
import { DialogWindow } from '../../../../shared/window/dialog-window.tsx'
import { useInviteChanges } from './member-queries.ts'
import { RoleMenu } from './role-menu.tsx'

type InviteWindowProps = {
  organizationId: string
  canGiveOwner: boolean
  isOpen: boolean
  onClose: () => void
}

export function InviteWindow({ isOpen, onClose, ...form }: InviteWindowProps) {
  const field = useRef<HTMLInputElement>(null)
  return (
    <DialogWindow title="Invite someone" isOpen={isOpen} onClose={onClose} firstField={field}>
      <InviteForm {...form} field={field} onClose={onClose} />
    </DialogWindow>
  )
}

type InviteFormProps = Omit<InviteWindowProps, 'isOpen'> & {
  field: RefObject<HTMLInputElement | null>
}

function InviteForm({ organizationId, canGiveOwner, field, onClose }: InviteFormProps) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<MemberRole>('member')
  const { send } = useInviteChanges(organizationId)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!send.isPending) send.mutate({ email, role })
  }

  if (send.data) {
    return (
      <div className="px-6 pt-2 pb-5">
        <p
          role="status"
          className="mb-5 text-[15px] leading-6 font-normal wrap-anywhere text-ink-soft"
        >
          {send.data.isEmailed
            ? `We emailed ${email}. You can also send the link yourself.`
            : `The invite wasn't emailed, so send ${email} this link yourself.`}
        </p>
        <CopyText hint="Works for 7 days, only for that email" text={send.data.link} />
        <div className="mt-6 flex justify-end">
          <Button look="main" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="px-6 pt-2 pb-5">
      <input
        ref={field}
        type="email"
        aria-label="Their email"
        placeholder="Their email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
        className="w-full bg-transparent text-xl leading-8 font-semibold outline-none placeholder:font-normal placeholder:text-ink-muted"
      />
      {send.error && (
        <p role="alert" className="mt-3 text-danger">
          {send.error.message}
        </p>
      )}
      <div className="mt-6 flex items-center justify-between">
        <div className="-ml-3">
          <RoleMenu label="Role" role={role} canGiveOwner={canGiveOwner} onChoose={setRole} />
        </div>
        <Button type="submit" look="main" disabled={!email.trim() || send.isPending}>
          Send invite
        </Button>
      </div>
    </form>
  )
}
