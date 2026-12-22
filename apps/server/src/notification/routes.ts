import { zValidator } from '@hono/zod-validator'
import { addDeviceInput, forgetDeviceInput, notificationInput } from '@tracker/contract'
import { and, eq, notificationChoice, pushDevice } from '@tracker/database'
import { Hono } from 'hono'
import { canSendEmail } from '../account/email/send-email.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { createPushKeys } from './push.ts'

export function createNotificationRoutes(services: Services) {
  const { database, environment } = services
  const { publicKey } = createPushKeys(environment.AUTH_SECRET)
  return new Hono()
    .use('/notifications/*', requireUser(services))
    .get('/notifications', async (context) => {
      const userId = context.var.user.id
      const [[choice], devices] = await Promise.all([
        database.select().from(notificationChoice).where(eq(notificationChoice.userId, userId)),
        database
          .select({ endpoint: pushDevice.endpoint })
          .from(pushDevice)
          .where(eq(pushDevice.userId, userId)),
      ])
      return context.json({
        publicKey,
        canEmail: canSendEmail(environment),
        byEmail: choice?.byEmail ?? true,
        endpoints: devices.map(({ endpoint }) => endpoint),
      })
    })
    .patch('/notifications', zValidator('json', notificationInput), async (context) => {
      const { byEmail } = context.req.valid('json')
      await database
        .insert(notificationChoice)
        .values({ userId: context.var.user.id, byEmail })
        .onConflictDoUpdate({ target: notificationChoice.userId, set: { byEmail } })
      return context.json({ saved: true })
    })
    .post('/notifications/devices', zValidator('json', addDeviceInput), async (context) => {
      const { endpoint, keys } = context.req.valid('json')
      const owner = { userId: context.var.user.id, publicKey: keys.p256dh, secret: keys.auth }
      await database
        .insert(pushDevice)
        .values({ endpoint, ...owner })
        .onConflictDoUpdate({ target: pushDevice.endpoint, set: owner })
      return context.json({ saved: true }, 201)
    })
    .post(
      '/notifications/devices/forget',
      zValidator('json', forgetDeviceInput),
      async (context) => {
        const { endpoint } = context.req.valid('json')
        await database
          .delete(pushDevice)
          .where(and(eq(pushDevice.endpoint, endpoint), eq(pushDevice.userId, context.var.user.id)))
        return context.json({ forgotten: true })
      },
    )
}
