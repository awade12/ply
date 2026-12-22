import { useQuery } from '@tanstack/react-query'
import { Button } from '../../shared/ui/button.tsx'
import { SettingRow, settingText } from '../settings/settings-page.tsx'
import { notificationsQuery, useNotifications } from './notification-queries.ts'

export function NotificationSetting() {
  const { data } = useQuery(notificationsQuery)
  const { turnOn, turnOff, setByEmail } = useNotifications()
  if (!data) return null
  const error = turnOn.error ?? turnOff.error ?? setByEmail.error

  return (
    <SettingRow
      label="When it’s your move"
      hint="And when someone mentions you, even with Ply closed"
    >
      {!data.canPush && <p className={`py-1 ${settingText}`}>This browser has no notifications.</p>}
      {data.isBlocked && (
        <p className={`py-1 ${settingText}`}>
          This browser is blocking notifications. Allow them for this site, or open Ply in another
          browser.
        </p>
      )}
      {data.canPush && !data.isBlocked && (
        <div className="flex min-h-8 w-full items-center gap-3">
          <p className={`flex-1 ${settingText}`}>
            Notifications on this device {data.isOn ? 'are on' : 'are off'}
          </p>
          {data.isOn ? (
            <Button look="bare" disabled={turnOff.isPending} onClick={() => turnOff.mutate()}>
              Turn off
            </Button>
          ) : (
            <Button disabled={turnOn.isPending} onClick={() => turnOn.mutate(data.publicKey)}>
              Turn on
            </Button>
          )}
        </div>
      )}
      {data.canEmail && (
        <div className="flex min-h-8 w-full items-center gap-3">
          <p className={`flex-1 ${settingText}`}>Emails {data.byEmail ? 'are on' : 'are off'}</p>
          <Button
            look={data.byEmail ? 'bare' : 'quiet'}
            disabled={setByEmail.isPending}
            onClick={() => setByEmail.mutate(!data.byEmail)}
          >
            {data.byEmail ? 'Turn off' : 'Turn on'}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="py-1 text-danger">
          {error.message}
        </p>
      )}
    </SettingRow>
  )
}
