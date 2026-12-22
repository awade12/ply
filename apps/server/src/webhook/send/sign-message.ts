// Follows standardwebhooks.com, so ready-made libraries can check a message.
// The secret comes from AUTH_SECRET and the webhook's id, so there is nothing secret to store.
import { createHmac, hkdfSync } from 'node:crypto'

const secretBytes = 24

const deriveSecret = (authSecret: string, webhookId: string) =>
  Buffer.from(hkdfSync('sha256', authSecret, '', `ply webhook ${webhookId}`, secretBytes))

export const showSecret = (authSecret: string, webhookId: string) =>
  `whsec_${deriveSecret(authSecret, webhookId).toString('base64')}`

export function signMessage(
  authSecret: string,
  webhookId: string,
  message: { id: string; body: string },
) {
  const seconds = String(Math.floor(Date.now() / 1000))
  const signature = createHmac('sha256', deriveSecret(authSecret, webhookId))
    .update(`${message.id}.${seconds}.${message.body}`)
    .digest('base64')
  return {
    'webhook-id': message.id,
    'webhook-timestamp': seconds,
    'webhook-signature': `v1,${signature}`,
  }
}
