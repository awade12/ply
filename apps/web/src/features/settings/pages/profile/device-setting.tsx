import { useQuery } from '@tanstack/react-query'
import { formatDay } from '../../../../shared/date/days.ts'
import { Button } from '../../../../shared/ui/button.tsx'
import { useSignOut } from '../../../account/use-sign-out.ts'
import { SettingRow, settingText } from '../../settings-page.tsx'
import { describeDevice } from './describe-device.ts'
import { devicesQuery, useSignOutOthers } from './profile-queries.ts'

export function DeviceSetting() {
  const { data: devices = [], error } = useQuery(devicesQuery)
  const signOutOthers = useSignOutOthers()
  const signOut = useSignOut()
  const problem = error ?? signOutOthers.error

  return (
    <SettingRow label="Where you're signed in">
      {devices.map(({ id, userAgent, usedAt, isThisOne }) => (
        <p key={id} className={`py-1 ${settingText}`}>
          {describeDevice(userAgent)},{' '}
          {isThisOne ? 'this device' : `last used ${formatDay(new Date(usedAt))}`}
        </p>
      ))}
      <div className="mt-1 flex gap-2">
        {devices.length > 1 && (
          <Button
            look="bare"
            disabled={signOutOthers.isPending}
            onClick={() => signOutOthers.mutate()}
          >
            Sign out the others
          </Button>
        )}
        <Button onClick={signOut}>Sign out</Button>
      </div>
      {problem && (
        <p role="alert" className="py-1 text-danger">
          {problem.message}
        </p>
      )}
    </SettingRow>
  )
}
