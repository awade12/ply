// People connect by signing in through their browser. Agents carry a key, which always starts with "tracker_".
import { requireMcpAuth } from '@better-auth/mcp'
import { createMcpHandler } from '@modelcontextprotocol/server'
import { agent, type Database, eq } from '@tracker/database'
import { Hono } from 'hono'
import { findAgentByKey } from '../agent/agent-key.ts'
import { findConnection } from '../connection/connections.ts'
import { connectionScopes, findMcpAddress } from '../connection/setup/mcp-address.ts'
import { announceChange, appName } from '../live/record-event.ts'
import type { Services } from '../services.ts'
import type { Actor } from './actor.ts'
import { createToolServer } from './tool-server.ts'

type SeenAgent = NonNullable<Awaited<ReturnType<typeof findAgentByKey>>>

const seenEveryMilliseconds = 60_000

const readKey = (header = '') => header.match(/^Bearer\s+(tracker_\S+)$/i)?.[1]

const readText = (value: unknown) => (typeof value === 'string' ? value : '')

const refuseAccess = (message: string, headers?: HeadersInit) =>
  Response.json({ error: message }, { status: 401, headers })

async function markSeen(database: Database, { id, organizationId, lastSeenAt }: SeenAgent) {
  const now = new Date()
  if (lastSeenAt && now.getTime() - lastSeenAt.getTime() < seenEveryMilliseconds) return
  await database.transaction(async (transaction) => {
    await transaction.update(agent).set({ lastSeenAt: now }).where(eq(agent.userId, id))
    await announceChange(transaction, { organizationId, kind: 'agent-seen' })
  })
}

export function createMcpRoute({ auth, database, environment, storage }: Services) {
  const address = findMcpAddress(environment)
  const details = new URL('/.well-known/oauth-protected-resource/api/mcp', address)
  const signInAgain = {
    'www-authenticate': `Bearer error="invalid_token", resource_metadata="${details}"`,
  }

  const runTools = (request: Request, actor: Actor) =>
    createMcpHandler(() =>
      createToolServer({ database, storage, address: environment.APP_URL, actor }),
    ).fetch(request)

  const answerPerson = requireMcpAuth(
    auth,
    async (request, claims) => {
      const organizationId = readText(claims.workspace)
      const grant = {
        userId: readText(claims.sub),
        clientId: readText(claims.azp),
        organizationId,
      }
      const found = await findConnection(database, grant)
      if (!found) return refuseAccess('This app was disconnected. Connect it again.', signInAgain)
      const { id, name } = found
      return appName.run(found.appName, () =>
        runTools(request, { id, name, organizationId, agent: null }),
      )
    },
    { resource: address, challengeScopes: connectionScopes },
  )

  return new Hono().all('/', async (context) => {
    const key = readKey(context.req.header('authorization'))
    if (!key) return answerPerson(context.req.raw)
    const found = await findAgentByKey(database, key)
    if (!found) return refuseAccess('This key is wrong or disconnected')
    await markSeen(database, found)
    const { id, name, organizationId, responsibleId } = found
    return runTools(context.req.raw, { id, name, organizationId, agent: { responsibleId } })
  })
}
