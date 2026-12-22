import { useQuery } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { Button } from '../../../../shared/ui/button.tsx'
import { notificationsQuery } from '../../../notification/notification-queries.ts'
import { SettingRow, settingText } from '../../settings-page.tsx'
import { useChangeEmail } from './profile-queries.ts'

const focusField = (field: HTMLInputElement | null) => field?.focus()

export function EmailSetting({ email }: { email: string }) {
  const { data: options } = useQuery(notificationsQuery)
  const [draft, setDraft] = useState<string>()
  const change = useChangeEmail()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (draft && !change.isPending) change.mutate(draft, { onSuccess: () => setDraft(undefined) })
  }

  return (
    <SettingRow label="Email" hint="Sign-in links go here">
      {draft === undefined ? (
        <div className="flex min-h-8 w-full items-center gap-3">
          <p className={`min-w-0 flex-1 truncate ${settingText}`}>{email}</p>
          <Button look="bare" onClick={() => setDraft('')}>
            Change
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex min-h-8 w-full items-center gap-2">
          <input
            ref={focusField}
            type="email"
            aria-label="New email"
            placeholder="New email"
            autoComplete="email"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setDraft(undefined)
            }}
            required
            className="min-w-0 flex-1 bg-transparent text-sm leading-6 font-normal text-ink outline-none placeholder:text-ink-muted @2xl:text-right"
          />
          <Button type="submit" disabled={!draft || change.isPending}>
            Change email
          </Button>
          <Button look="bare" onClick={() => setDraft(undefined)}>
            Cancel
          </Button>
        </form>
      )}
      {change.isSuccess && draft === undefined && (
        <p role="status" className={`py-1 ${settingText}`}>
          {options?.canEmail
            ? `Open the link we sent to ${email}. Then we send one to ${change.variables} to finish.`
            : "Email isn't set up here, so the link to confirm is in the server log."}
        </p>
      )}
      {change.error && (
        <p role="alert" className="py-1 text-danger">
          {change.error.message}
        </p>
      )}
    </SettingRow>
  )
}
