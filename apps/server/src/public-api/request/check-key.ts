// While a request is answered, history gets the key's name and access.ts keeps it inside the key's workspace.
import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import { findKey, readKey } from '../../api-key/find-key.ts'
import { keyInUse } from '../../api-key/key-in-use.ts'
import { appName } from '../../live/record-event.ts'
import type { Actor } from '../../mcp/actor.ts'
import type { Services } from '../../services.ts'

export type WithKey = { Variables: { actor: Actor; keyId: string } }

export function checkKey({ database }: Pick<Services, 'database'>) {
  return createMiddleware<WithKey>(async (context, next) => {
    const key = readKey(context.req.header('authorization'))
    if (!key) {
      context.header('WWW-Authenticate', 'Bearer')
      throw new HTTPException(401, {
        message: 'Send your key in a header like "Authorization: Bearer ply_…"',
      })
    }
    const found = await findKey(database, key)
    if (!found) throw new HTTPException(401, { message: 'This key is wrong or was removed' })
    const { id, name, organizationId, user } = found
    context.set('keyId', id)
    context.set('actor', { id: user.id, name: user.name, organizationId, agent: null })
    await keyInUse.run({ organizationId }, () => appName.run(name, next))
  })
}
