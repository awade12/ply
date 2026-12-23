import { Hono } from 'hono'
import { isMember, requireMember } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { openStream } from './open-stream.ts'

const heartbeatMilliseconds = 25_000

export function createLiveRoutes(services: Services) {
  return new Hono().use(requireUser(services)).get('/:organizationId', async (context) => {
    const organizationId = context.req.param('organizationId')
    const userId = context.var.user.id
    await requireMember(services.database, organizationId, userId)

    return openStream(context, async (stream) => {
      const unsubscribe = services.feed.subscribe(organizationId, (event) => {
        void stream.writeSSE({ data: JSON.stringify(event) })
      })
      stream.onAbort(unsubscribe)
      while (!stream.aborted && (await isMember(services.database, organizationId, userId))) {
        await stream.writeSSE({ event: 'heartbeat', data: '' })
        await stream.sleep(heartbeatMilliseconds)
      }
      unsubscribe()
    })
  })
}
