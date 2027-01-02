// Stands in for Apple on this computer, so the real HTTP/2 conversation runs without a key or an iPhone.
import { generateKeyPairSync, verify } from 'node:crypto'
import { createServer, type IncomingHttpHeaders } from 'node:http2'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { readEnvironment } from '../../src/environment.ts'
import { createSendPush } from '../../src/notification/push.ts'

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
const base = {
  DATABASE_URL: 'postgres://unused',
  APP_URL: 'http://localhost:5173',
  AUTH_SECRET: 'only-for-tests-'.repeat(3),
}
const apple = { APPLE_TEAM_ID: 'TEAM', APPLE_PUSH_KEY_ID: 'KEY', APPLE_PUSH_KEY: pem }
const message = { title: 'Your move', body: 'Refund', url: 'https://ply.example.com/a', tag: 'one' }

const heard: { headers: IncomingHttpHeaders; body: string }[] = []
const answers: [number, string][] = []
const server = createServer((request, response) => {
  let body = ''
  request.on('data', (part) => {
    body += part
  })
  request.on('end', () => {
    heard.push({ headers: request.headers, body })
    const [status, reason] = answers.shift() ?? [200, '']
    response.writeHead(status)
    response.end(reason && JSON.stringify({ reason }))
  })
})

let endpoint = ''
beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  endpoint = `http://127.0.0.1:${port}/3/device/abc`
})
afterAll(() => {
  server.close()
})

const createPhone = () => ({ endpoint, publicKey: null, secret: null })

it('signs in to Apple and sends the words and the address', async () => {
  const send = createSendPush(readEnvironment({ ...base, ...apple }))
  expect(await send(createPhone(), message)).toEqual({ isGone: false })
  const [{ headers, body } = { headers: {}, body: '' }] = heard
  expect(headers[':path']).toBe('/3/device/abc')
  expect(headers['apns-topic']).toBe('com.wadeholdings.ply')
  expect(JSON.parse(body)).toEqual({
    aps: { alert: { title: 'Your move', body: 'Refund' }, sound: 'default' },
    body: { url: message.url },
  })
  const [head = '', claims = '', signature = ''] = (headers.authorization ?? '')
    .replace('bearer ', '')
    .split('.')
  expect(JSON.parse(Buffer.from(head, 'base64url').toString())).toEqual({
    alg: 'ES256',
    kid: 'KEY',
  })
  const key = { key: publicKey, dsaEncoding: 'ieee-p1363' as const }
  const signed = Buffer.from(`${head}.${claims}`)
  expect(verify('sha256', signed, key, Buffer.from(signature, 'base64url'))).toBe(true)
})

it('takes the key on one line, and keeps long messages small enough', async () => {
  const oneLine = { ...apple, APPLE_PUSH_KEY: pem.replaceAll('\n', '\\n') }
  const send = createSendPush(readEnvironment({ ...base, ...oneLine }))
  await send(createPhone(), { ...message, body: '字'.repeat(5000) })
  expect(Buffer.byteLength(heard.at(-1)?.body ?? '')).toBeLessThan(4096)
})

it('knows when a phone is gone, and says so when the key is wrong', async () => {
  const send = createSendPush(readEnvironment({ ...base, ...apple }))
  answers.push([410, 'Unregistered'], [400, 'BadDeviceToken'], [403, 'InvalidProviderToken'])
  expect(await send(createPhone(), message)).toEqual({ isGone: true })
  expect(await send(createPhone(), message)).toEqual({ isGone: true })
  await expect(send(createPhone(), message)).rejects.toThrow('403 InvalidProviderToken')
})

it('sends nothing without a key, and wants all of its parts', async () => {
  const before = heard.length
  await createSendPush(readEnvironment(base))(createPhone(), message)
  expect(heard).toHaveLength(before)
  expect(() => readEnvironment({ ...base, APPLE_PUSH_KEY: pem })).toThrow('APPLE_TEAM_ID')
})
