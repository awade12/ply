// Resend refuses requests without a User-Agent.
import { z } from 'zod'
import type { SendEmail } from './send-email.ts'

const address = 'https://api.resend.com/emails'
const waitMilliseconds = 15_000
const problem = z.object({ message: z.string() })

export function createResendSender(key: string, from: string): SendEmail {
  return async ({ to, subject, text }) => {
    const response = await fetch(address, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${key}`,
        'content-type': 'application/json',
        'user-agent': 'ply',
      },
      body: JSON.stringify({ from, to, subject, text }),
      signal: AbortSignal.timeout(waitMilliseconds),
    })
    if (response.ok) return
    const { data } = problem.safeParse(await response.json().catch(() => null))
    throw new Error(`Resend did not send the email (${response.status}). ${data?.message ?? ''}`)
  }
}
