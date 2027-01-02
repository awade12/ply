import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import type { Services } from '../services.ts'
import { readSession } from './phone/phone-session.ts'

type SignedInUser = { id: string; name: string; email: string }

export type SignedIn = { Variables: { user: SignedInUser; sessionId: string } }

export function requireUser({ auth }: Pick<Services, 'auth'>) {
  return createMiddleware<SignedIn>(async (context, next) => {
    const session = await readSession(auth, context.req.raw.headers)
    if (!session) throw new HTTPException(401, { message: 'Sign in first' })
    context.set('user', session.user)
    context.set('sessionId', session.session.id)
    await next()
  })
}
