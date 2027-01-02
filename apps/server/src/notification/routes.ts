import { zValidator } from '@hono/zod-validator'
import {
  addDeviceInput,
  addPhoneInput,
  findToday,
  forgetDeviceInput,
  notificationInput,
} from '@tracker/contract'
import { and, eq, notificationChoice, pushDevice, sql } from '@tracker/database'
import { Hono } from 'hono'
import { canSendEmail } from '../account/email/send-email.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { canReachPhones, findPhoneAddress } from './phone/send-to-phone.ts'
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
        canReachPhones: canReachPhones(environment),
        canEmail: canSendEmail(environment),
        byEmail: choice?.byEmail ?? true,
        forDueDates: choice?.forDueDates ?? true,
        timeZone: choice?.timeZone ?? null,
        endpoints: devices.map(({ endpoint }) => endpoint),
      })
    })
    .patch('/notifications', zValidator('json', notificationInput), async (context) => {
      const input = context.req.valid('json')
      const today = input.timeZone && findToday(input.timeZone)
      const remindedOn = today && sql`coalesce(${notificationChoice.remindedOn}, ${today}::date)`
      await database
        .insert(notificationChoice)
        .values({ userId: context.var.user.id, ...input, remindedOn: today })
        .onConflictDoUpdate({
          target: notificationChoice.userId,
          set: { ...input, remindedOn: remindedOn || undefined },
        })
      return context.json({ saved: true })
    })
    .post('/notifications/devices', zValidator('json', addDeviceInput), async (context) => {
      const { endpoint, keys } = context.req.valid('json')
      const owner = {
        userId: context.var.user.id,
        publicKey: keys.p256dh,
        secret: keys.auth,
        sessionId: null,
      }
      await database
        .insert(pushDevice)
        .values({ endpoint, ...owner })
        .onConflictDoUpdate({ target: pushDevice.endpoint, set: owner })
      return context.json({ saved: true }, 201)
    })
    .post('/notifications/phones', zValidator('json', addPhoneInput), async (context) => {
      const owner = {
        userId: context.var.user.id,
        sessionId: context.var.sessionId,
        publicKey: null,
        secret: null,
      }
      await database
        .insert(pushDevice)
        .values({ endpoint: findPhoneAddress(context.req.valid('json')), ...owner })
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
