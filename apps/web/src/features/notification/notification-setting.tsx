import { useQuery } from '@tanstack/react-query'
import { Button } from '../../shared/ui/button.tsx'
import { SettingRow, settingText } from '../settings/settings-page.tsx'
import { notificationsQuery, useNotifications } from './notification-queries.ts'

type ChoiceProps = { text: string; isOn: boolean; isBusy: boolean; onChange: () => void }

function Choice({ text, isOn, isBusy, onChange }: ChoiceProps) {
  return (
    <div className="flex min-h-8 w-full items-center gap-3">
      <p className={`flex-1 ${settingText}`}>
        {text} {isOn ? 'are on' : 'are off'}
      </p>
      <Button look={isOn ? 'bare' : 'quiet'} disabled={isBusy} onClick={onChange}>
        {isOn ? 'Turn off' : 'Turn on'}
      </Button>
    </div>
  )
}

export function NotificationSetting() {
  const { data } = useQuery(notificationsQuery)
  const { turnOn, turnOff, change } = useNotifications()
  if (!data) return null
  const { isOn, byEmail, forDueDates, publicKey } = data
  const error = turnOn.error ?? turnOff.error ?? change.error

  return (
    <SettingRow
      label="When it’s your move"
      hint="And when someone mentions you or something is due, even with Ply closed"
    >
      {!data.canPush && <p className={`py-1 ${settingText}`}>This browser has no notifications.</p>}
      {data.isBlocked && (
        <p className={`py-1 ${settingText}`}>
          This browser is blocking notifications. Allow them for this site, or open Ply in another
          browser.
        </p>
      )}
      {data.canPush && !data.isBlocked && (
        <Choice
          text="Notifications on this device"
          isOn={isOn}
          isBusy={turnOn.isPending || turnOff.isPending}
          onChange={() => (isOn ? turnOff.mutate() : turnOn.mutate(publicKey))}
        />
      )}
      {data.canEmail && (
        <Choice
          text="Emails"
          isOn={byEmail}
          isBusy={change.isPending}
          onChange={() => change.mutate({ byEmail: !byEmail })}
        />
      )}
      <Choice
        text="Morning reminders for due dates"
        isOn={forDueDates}
        isBusy={change.isPending}
        onChange={() => change.mutate({ forDueDates: !forDueDates })}
      />
      {error && (
        <p role="alert" className="py-1 text-danger">
          {error.message}
        </p>
      )}
    </SettingRow>
  )
}
