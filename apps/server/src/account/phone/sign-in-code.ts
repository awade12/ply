// The browser hands the phone app a code that works once, for two minutes.
// The app keeps a secret that never leaves it, so another app that catches the code can't use it.
import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'
import type { Auth } from '../auth.ts'

const codeMilliseconds = 120_000
const secretBytes = 32
const saved = z.object({ userId: z.string(), challenge: z.string() })

const hash = (text: string) => createHash('sha256').update(text).digest('base64url')
const nameCode = (code: string) => `phone-sign-in:${hash(code)}`

export async function createCode(auth: Auth, userId: string, challenge: string) {
  const { internalAdapter } = await auth.$context
  const code = randomBytes(secretBytes).toString('base64url')
  await internalAdapter.createVerificationValue({
    identifier: nameCode(code),
    value: JSON.stringify({ userId, challenge }),
    expiresAt: new Date(Date.now() + codeMilliseconds),
  })
  return code
}

export async function takeCode(auth: Auth, code: string, verifier: string) {
  const { internalAdapter } = await auth.$context
  const found = await internalAdapter.consumeVerificationValue(nameCode(code))
  if (!found || found.expiresAt < new Date()) return null
  const { userId, challenge } = saved.parse(JSON.parse(found.value))
  return hash(verifier) === challenge ? userId : null
}
