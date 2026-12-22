import { eq, pushDevice } from '@tracker/database'
import { canSendEmail } from '../account/email/send-email.ts'
import type { Services } from '../services.ts'
import type { PushMessage } from './push.ts'

export type TellServices = Pick<
  Services,
  'database' | 'environment' | 'feed' | 'sendEmail' | 'sendPush'
>

type Receiver = { userId: string; email: string; byEmail: boolean | null; slug: string }

export const findPlace = (appUrl: string, slug: string) => `${appUrl.replace(/\/$/, '')}/${slug}`

export async function tellPerson(
  { database, environment, sendEmail, sendPush }: TellServices,
  { userId, email, byEmail, slug }: Receiver,
  message: PushMessage,
) {
  const { title, body, url } = message
  const devices = await database.select().from(pushDevice).where(eq(pushDevice.userId, userId))
  const pushes = devices.map(async (device) => {
    const { isGone } = await sendPush(device, message)
    if (isGone) await database.delete(pushDevice).where(eq(pushDevice.id, device.id))
  })
  const settings = `${findPlace(environment.APP_URL, slug)}/settings`
  const text = `${title}.\n\n${body}\n\nOpen it: ${url}\n\nTo stop these emails, go to ${settings}`
  const canEmail = canSendEmail(environment) && byEmail !== false
  const emails = canEmail ? [sendEmail({ to: email, subject: title, text })] : []
  for (const result of await Promise.allSettled([...pushes, ...emails])) {
    if (result.status === 'rejected') console.error('A notification was not sent', result.reason)
  }
}
