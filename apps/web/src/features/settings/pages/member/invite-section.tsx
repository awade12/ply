import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { formatDay } from '../../../../shared/date/days.ts'
import { Button } from '../../../../shared/ui/button.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import type { Workspace } from '../../../team/workspace-queries.ts'
import { InviteWindow } from './invite-window.tsx'
import { type Invite, invitesQuery, useInviteChanges } from './member-queries.ts'
import { nameRole } from './role-menu.tsx'

export function InviteSection({ workspace }: { workspace: Workspace }) {
  const { data: invites = [], error } = useQuery(invitesQuery(workspace.id))
  const { cancel } = useInviteChanges(workspace.id)
  const [isOpen, setIsOpen] = useState(false)
  const problem = error ?? cancel.error

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="-mx-2.5 mt-1 flex min-h-11 w-[calc(100%+20px)] items-center gap-3.5 rounded-lg px-2.5 text-ink-soft transition-colors hover:bg-selected hover:text-ink"
      >
        <span className="grid w-8 place-items-center">
          <Icon name="plus" />
        </span>
        Invite someone
      </button>
      {problem && (
        <p role="alert" className="mt-3 text-danger">
          {problem.message}
        </p>
      )}
      {invites.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm">Invited</h2>
          <ul className="mt-1 flex flex-col">
            {invites.map((invite) => (
              <InviteRow
                key={invite.id}
                invite={invite}
                isBusy={cancel.isPending}
                onCancel={() => cancel.mutate(invite.id)}
              />
            ))}
          </ul>
        </section>
      )}
      <InviteWindow
        organizationId={workspace.id}
        canGiveOwner={workspace.role === 'owner'}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </>
  )
}

type InviteRowProps = { invite: Invite; isBusy: boolean; onCancel: () => void }

function InviteRow({ invite, isBusy, onCancel }: InviteRowProps) {
  const [copied, setCopied] = useState<string>()
  const { email, role, expiresAt, link } = invite

  function copy() {
    navigator.clipboard.writeText(link).then(
      () => setCopied('Copied'),
      () => setCopied("Couldn't copy"),
    )
  }

  return (
    <li className="flex min-h-13 items-center gap-1">
      <div className="min-w-0 flex-1">
        <p className="truncate font-normal text-ink">{email}</p>
        <p className="truncate font-normal text-ink-muted">
          {nameRole(role)}, works until {formatDay(new Date(expiresAt))}
        </p>
      </div>
      <Button look="bare" aria-label={`Copy the link for ${email}`} onClick={copy}>
        {copied ?? 'Copy link'}
      </Button>
      <Button
        look="bare"
        className="-mr-3"
        disabled={isBusy}
        aria-label={`Cancel the invite for ${email}`}
        onClick={onCancel}
      >
        Cancel
      </Button>
    </li>
  )
}
