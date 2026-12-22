// Runs the real library up to the point where it needs the internet: a closed port refuses the message.
import { createECDH, randomBytes } from 'node:crypto'
import { expect, it } from 'vitest'
import { readEnvironment } from '../../src/environment.ts'
import { createPushKeys, createSendPush } from '../../src/notification/push.ts'

const environment = readEnvironment({
  DATABASE_URL: 'postgres://unused',
  APP_URL: 'http://localhost:5173',
  AUTH_SECRET: 'only-for-tests-'.repeat(3),
})

it('makes the same keys every time and encrypts a message', async () => {
  const { publicKey } = createPushKeys(environment.AUTH_SECRET)
  expect(createPushKeys(environment.AUTH_SECRET).publicKey).toBe(publicKey)
  expect(Buffer.from(publicKey, 'base64url')).toHaveLength(65)

  const browser = createECDH('prime256v1')
  const device = {
    endpoint: 'https://127.0.0.1:1/push',
    publicKey: browser.generateKeys('base64url'),
    secret: randomBytes(16).toString('base64url'),
  }
  const message = { title: 'Your move', body: 'Refund', url: '/', tag: 'one' }
  await expect(createSendPush(environment)(device, message)).rejects.toThrow('ECONNREFUSED')
})
