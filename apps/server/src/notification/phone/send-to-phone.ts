// Messages go straight to Apple, which only takes them over HTTP/2. Nobody else sees what they say.
import { createHash } from 'node:crypto'
import { connect } from 'node:http2'
import type { addPhoneInput } from '@tracker/contract'
import type { z } from 'zod'
import type { Environment } from '../../environment.ts'
import type { PushMessage } from '../push.ts'
import { createApplePass } from './apple-pass.ts'

const keepSeconds = 86_400
const maxMilliseconds = 10_000
const maxLetters = 600

export const canReachPhones = ({ APPLE_PUSH_KEY }: Environment) => Boolean(APPLE_PUSH_KEY)

export const findPhoneAddress = ({ token, isTest }: z.infer<typeof addPhoneInput>) =>
  `https://api.${isTest ? 'sandbox.' : ''}push.apple.com/3/device/${token}`

const shorten = (text: string) =>
  text.length > maxLetters ? `${text.slice(0, maxLetters).trimEnd()}…` : text

const writeMessage = ({ title, body, url }: PushMessage) =>
  JSON.stringify({
    aps: { alert: { title: shorten(title), body: shorten(body) }, sound: 'default' },
    body: { url },
  })

function post(address: string, headers: Record<string, string>, body: string) {
  const { origin, pathname } = new URL(address)
  return new Promise<{ status: number; reason: string }>((resolve, reject) => {
    const connection = connect(origin)
    const fail = (error: Error) => {
      connection.destroy()
      reject(error)
    }
    connection.on('error', fail)
    connection.setTimeout(maxMilliseconds, () => fail(new Error("Apple didn't answer")))
    const request = connection.request({ ':method': 'POST', ':path': pathname, ...headers })
    let status = 0
    let answer = ''
    request.setEncoding('utf8')
    request.on('response', (found) => {
      status = Number(found[':status'])
    })
    request.on('data', (part: string) => {
      answer += part
    })
    request.on('error', fail)
    request.on('end', () => {
      connection.close()
      resolve({ status, reason: answer.match(/"reason"\s*:\s*"(\w+)"/)?.[1] ?? '' })
    })
    request.end(body)
  })
}

export function createSendToPhone(environment: Environment) {
  const makePass = createApplePass(environment)

  return async (address: string, message: PushMessage) => {
    if (!canReachPhones(environment)) return { isGone: false }
    const headers = {
      authorization: `bearer ${makePass()}`,
      'apns-topic': environment.APPLE_APP_ID,
      'apns-push-type': 'alert',
      'apns-priority': '10',
      'apns-expiration': String(Math.floor(Date.now() / 1000) + keepSeconds),
      'apns-collapse-id': createHash('sha256').update(message.tag).digest('hex'),
    }
    const { status, reason } = await post(address, headers, writeMessage(message))
    if (status === 200) return { isGone: false }
    if (status === 410 || reason === 'BadDeviceToken') return { isGone: true }
    throw new Error(`Apple refused a notification: ${status} ${reason}`)
  }
}
