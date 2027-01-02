import { zValidator } from '@hono/zod-validator'
import { allowPhoneInput, phoneScheme, startPhoneInput } from '@tracker/contract'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { Services } from '../../services.ts'
import { requireUser } from '../session.ts'
import { endPhoneSession, startPhoneSession } from './phone-session.ts'
import { createCode, takeCode } from './sign-in-code.ts'

export function createPhoneRoutes(services: Services) {
  const { auth } = services
  return new Hono()
    .post('/sessions', zValidator('json', startPhoneInput), async (context) => {
      const { code, verifier } = context.req.valid('json')
      const userId = await takeCode(auth, code, verifier)
      if (!userId) throw new HTTPException(401, { message: 'That sign-in ran out. Try again.' })
      return context.json({ token: await startPhoneSession(auth, userId) }, 201)
    })
    .delete('/sessions', async (context) => {
      await endPhoneSession(auth, context.req.raw.headers)
      return context.json({ signedOut: true })
    })
    .use(requireUser(services))
    .get('/user', (context) => {
      const { id, name, email } = context.var.user
      return context.json({ id, name, email })
    })
    .post('/codes', zValidator('json', allowPhoneInput), async (context) => {
      const { challenge } = context.req.valid('json')
      const code = await createCode(auth, context.var.user.id, challenge)
      return context.json({ url: `${phoneScheme}://signed-in?code=${code}` }, 201)
    })
}
