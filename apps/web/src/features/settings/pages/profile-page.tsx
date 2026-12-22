import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { formatDay } from '../../../shared/date/days.ts'
import { EditableText } from '../../../shared/text/editable-text.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { sessionQuery } from '../../account/session-query.ts'
import { NotificationSetting } from '../../notification/notification-setting.tsx'
import { SettingRow, SettingsPage, settingText } from '../settings-page.tsx'
import { passkeysQuery, useChangeName, usePasskeys } from '../settings-queries.ts'
import { DeviceSetting } from './profile/device-setting.tsx'
import { EmailSetting } from './profile/email-setting.tsx'

export function ProfilePage() {
  const { data: session } = useQuery(sessionQuery)
  const { data: passkeys } = useQuery(passkeysQuery)
  const [removedId, setRemovedId] = useState<string>()
  const changeName = useChangeName()
  const { add, remove } = usePasskeys()
  const user = session?.data?.user
  if (!user) return null

  return (
    <SettingsPage
      title="Profile"
      intro="How you show up to everyone you work with."
      error={changeName.error ?? add.error ?? remove.error}
    >
      <SettingRow label="Name">
        <EditableText
          label="Name"
          placeholder="Your name"
          value={user.name}
          maxLength={80}
          isRequired
          onSave={(name) => changeName.mutate(name)}
          className={settingText}
        />
      </SettingRow>
      <EmailSetting email={user.email} />
      <NotificationSetting />
      <SettingRow label="Passkeys" hint="Sign in with your fingerprint, face or device PIN">
        {passkeys?.map(({ id, name, createdAt }) => (
          <div key={id} className="flex min-h-8 w-full items-center gap-3">
            <span className="min-w-0 flex-1 truncate text-sm font-normal text-ink-soft @2xl:text-right">
              {name || 'Passkey'}, added {formatDay(new Date(createdAt))}
            </span>
            {removedId === id ? (
              <>
                <Button look="bare" onClick={() => setRemovedId(undefined)}>
                  Keep it
                </Button>
                <Button
                  className="text-danger!"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(id)}
                >
                  Remove passkey
                </Button>
              </>
            ) : (
              <Button look="bare" onClick={() => setRemovedId(id)}>
                Remove
              </Button>
            )}
          </div>
        ))}
        <Button disabled={add.isPending} onClick={() => add.mutate()}>
          Add a passkey
        </Button>
      </SettingRow>
      <DeviceSetting />
    </SettingsPage>
  )
}
