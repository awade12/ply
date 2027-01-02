import { Press } from '../../shared/button/press.tsx'
import { Words } from '../../shared/text/words.tsx'
import { useNotifications } from './use-notifications.ts'

const notes = {
  allowed: 'On. Change them in Settings',
  blocked: 'Off. Turn them on in Settings',
  'not-asked': 'Off. Tap to turn them on',
}

export function NotifyLine() {
  const { permission, turnOn } = useNotifications()
  if (!permission) return null
  return (
    <Press
      label={`Notifications, ${notes[permission]}`}
      onPress={turnOn}
      className="min-h-13 justify-center px-6 pb-2"
    >
      <Words className="text-[17px] leading-6 font-medium text-ink">Notifications</Words>
      <Words className="text-sm leading-5 text-ink-muted">{notes[permission]}</Words>
    </Press>
  )
}
