// Better Auth's own list hands every session's secret to the browser, so this one leaves them out.
import { and, desc, eq, gt, session } from '@tracker/database'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { Services } from '../../services.ts'
import { readSession } from '../phone/phone-session.ts'
import { requireUser } from '../session.ts'

export function createDeviceRoutes(services: Services) {
  const { auth, database } = services
  return new Hono().use('/devices', requireUser(services)).get('/devices', async (context) => {
    const current = await readSession(auth, context.req.raw.headers)
    if (!current) throw new HTTPException(401, { message: 'Sign in first' })
    const found = await database
      .select({
        id: session.id,
        userAgent: session.userAgent,
        signedInAt: session.createdAt,
        usedAt: session.updatedAt,
      })
      .from(session)
      .where(and(eq(session.userId, context.var.user.id), gt(session.expiresAt, new Date())))
      .orderBy(desc(session.updatedAt))
    return context.json(
      found.map((device) => ({ ...device, isThisOne: device.id === current.session.id })),
    )
  })
}
