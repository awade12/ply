// The key pair comes from AUTH_SECRET, so there is nothing extra to set up or keep.
import { createECDH, hkdfSync } from 'node:crypto'
import { sendNotification, WebPushError } from 'web-push'
import type { Environment } from '../environment.ts'
import { createSendToPhone } from './phone/send-to-phone.ts'

export type PushMessage = { title: string; body: string; url: string; tag: string }
export type Device = { endpoint: string; publicKey: string | null; secret: string | null }

const goneStatuses = new Set([403, 404, 410])
const keepSeconds = 86_400
const maxMilliseconds = 10_000

export function createPushKeys(secret: string) {
  const bytes = hkdfSync('sha256', secret, '', 'tracker push notifications', 32)
  const privateKey = Buffer.from(bytes)
  const pair = createECDH('prime256v1')
  pair.setPrivateKey(privateKey)
  return {
    publicKey: pair.getPublicKey('base64url'),
    privateKey: privateKey.toString('base64url'),
  }
}

export function createSendPush(environment: Environment) {
  const { APP_URL, AUTH_SECRET } = environment
  const subject = APP_URL.startsWith('https:') ? APP_URL : 'mailto:tracker@example.com'
  const vapidDetails = { subject, ...createPushKeys(AUTH_SECRET) }

  const sendToPhone = createSendToPhone(environment)

  return async ({ endpoint, publicKey, secret }: Device, message: PushMessage) => {
    if (!publicKey || !secret) return sendToPhone(endpoint, message)
    try {
      await sendNotification(
        { endpoint, keys: { p256dh: publicKey, auth: secret } },
        JSON.stringify(message),
        { vapidDetails, TTL: keepSeconds, timeout: maxMilliseconds, urgency: 'high' },
      )
      return { isGone: false }
    } catch (error) {
      if (error instanceof WebPushError && goneStatuses.has(error.statusCode)) {
        return { isGone: true }
      }
      throw error
    }
  }
}

export type SendPush = ReturnType<typeof createSendPush>
