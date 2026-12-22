// Counts live in memory, which fits one server. Every key starts fresh each minute.
import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import type { WithKey } from './check-key.ts'

export const requestsPerMinute = 300
const windowMilliseconds = 60_000

export function limitRequests(limit = requestsPerMinute) {
  const windows = new Map<string, { count: number; endsAt: number }>()

  function countRequest(keyId: string, now: number) {
    const current = windows.get(keyId)
    if (current && current.endsAt > now) {
      current.count += 1
      return current
    }
    for (const [id, { endsAt }] of windows) if (endsAt <= now) windows.delete(id)
    const started = { count: 1, endsAt: now + windowMilliseconds }
    windows.set(keyId, started)
    return started
  }

  return createMiddleware<WithKey>(async (context, next) => {
    const now = Date.now()
    const { count, endsAt } = countRequest(context.var.keyId, now)
    const seconds = String(Math.ceil((endsAt - now) / 1000))
    context.header('RateLimit-Limit', String(limit))
    context.header('RateLimit-Remaining', String(Math.max(0, limit - count)))
    context.header('RateLimit-Reset', seconds)
    if (count > limit) {
      context.header('Retry-After', seconds)
      throw new HTTPException(429, {
        message: `A key can make ${limit} requests a minute. Try again in ${seconds} seconds`,
      })
    }
    await next()
  })
}
