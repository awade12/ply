// Apple lets a server in with a short note signed by its key. It refuses notes older than an hour,
// and ones made more often than every 20 minutes, so each is used for 40.
import { createPrivateKey, sign } from 'node:crypto'
import type { Environment } from '../../environment.ts'

const keepMilliseconds = 40 * 60_000

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

export function readAppleKey(text: string) {
  const key = text.replace(/-----[A-Z ]+-----/g, '').replace(/\\n|\s/g, '')
  return createPrivateKey({ key: Buffer.from(key, 'base64'), format: 'der', type: 'pkcs8' })
}

export function createApplePass(environment: Environment) {
  const { APPLE_PUSH_KEY = '', APPLE_PUSH_KEY_ID, APPLE_TEAM_ID } = environment
  let pass = ''
  let madeAt = Number.NEGATIVE_INFINITY

  return (now = Date.now()) => {
    if (now - madeAt < keepMilliseconds) return pass
    const head = encode({ alg: 'ES256', kid: APPLE_PUSH_KEY_ID })
    const words = `${head}.${encode({ iss: APPLE_TEAM_ID, iat: Math.floor(now / 1000) })}`
    const key = readAppleKey(APPLE_PUSH_KEY)
    const signature = sign('sha256', Buffer.from(words), { key, dsaEncoding: 'ieee-p1363' })
    pass = `${words}.${signature.toString('base64url')}`
    madeAt = now
    return pass
  }
}
