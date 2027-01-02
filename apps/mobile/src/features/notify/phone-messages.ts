// Everything the iPhone itself does with notifications. Expo Go can't get them, so there this does nothing.
import { type Client, readJson } from '@tracker/client'
import { isRunningInExpoGo } from 'expo'

export type Permission = 'allowed' | 'blocked' | 'not-asked'

const loadMessages = () => import('expo-notifications')

const readAnswer = ({ granted, canAskAgain }: { granted: boolean; canAskAgain: boolean }) =>
  granted ? 'allowed' : canAskAgain ? 'not-asked' : 'blocked'

export async function readPermission(): Promise<Permission> {
  if (isRunningInExpoGo()) return 'blocked'
  const { getPermissionsAsync } = await loadMessages()
  return readAnswer(await getPermissionsAsync())
}

export async function askPermission(): Promise<Permission> {
  const { requestPermissionsAsync } = await loadMessages()
  return readAnswer(
    await requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    }),
  )
}

export async function addPhone(api: Client) {
  const { getDevicePushTokenAsync } = await loadMessages()
  const { getIosPushNotificationServiceEnvironmentAsync } = await import('expo-application')
  const { data: token } = await getDevicePushTokenAsync()
  const isTest = (await getIosPushNotificationServiceEnvironmentAsync()) === 'development'
  await readJson(api.notifications.phones.$post({ json: { token, isTest } }))
}

export async function removePhone() {
  if (isRunningInExpoGo()) return
  const { unregisterForNotificationsAsync } = await loadMessages()
  await unregisterForNotificationsAsync()
}

export async function watchTaps(onTap: (url: string) => void) {
  if (isRunningInExpoGo()) return () => undefined
  const messages = await loadMessages()
  messages.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  })

  let lastId = ''
  function open(tapped: ReturnType<typeof messages.getLastNotificationResponse>) {
    if (!tapped) return
    messages.clearLastNotificationResponse()
    const { identifier, content } = tapped.notification.request
    if (identifier === lastId) return
    lastId = identifier
    if (typeof content.data?.url === 'string') onTap(content.data.url)
  }

  open(messages.getLastNotificationResponse())
  const taps = messages.addNotificationResponseReceivedListener(open)
  return () => taps.remove()
}
