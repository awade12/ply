import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import type { Services } from '../services.ts'

type SignedInUser = { id: string; name: string; email: string }

export type SignedIn = { Variables: { user: SignedInUser } }

export function requireUser({ auth }: Pick<Services, 'auth'>) {
  return createMiddleware<SignedIn>(async (context, next) => {
    const session = await auth.api.getSession({ headers: context.req.raw.headers })
    if (!session) throw new HTTPException(401, { message: 'Sign in first' })
    context.set('user', session.user)
    await next()
  })
}
