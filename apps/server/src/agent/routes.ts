import { zValidator } from '@hono/zod-validator'
import { createAgentInput, updateAgentInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireMember } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { addAgent } from './add-agent.ts'
import { disconnectAgent, editAgent, replaceKey } from './change-agent.ts'
import { listAgents } from './list-agents.ts'

const agentPath = zValidator('param', z.object({ agentId: z.uuid() }))

export function createAgentRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/workspaces/:organizationId/agents', async (context) => {
      const organizationId = context.req.param('organizationId')
      await requireMember(database, organizationId, context.var.user.id)
      return context.json(await listAgents(database, organizationId))
    })
    .post(
      '/workspaces/:organizationId/agents',
      zValidator('json', createAgentInput),
      async (context) => {
        const organizationId = context.req.param('organizationId')
        const input = context.req.valid('json')
        const added = await addAgent(database, context.var.user.id, organizationId, input)
        return context.json(added, 201)
      },
    )
    .patch('/agents/:agentId', agentPath, zValidator('json', updateAgentInput), async (context) => {
      const { agentId } = context.req.valid('param')
      await editAgent(database, context.var.user.id, agentId, context.req.valid('json'))
      return context.json({ saved: true })
    })
    .post('/agents/:agentId/key', agentPath, async (context) => {
      const { agentId } = context.req.valid('param')
      return context.json(await replaceKey(database, context.var.user.id, agentId), 201)
    })
    .delete('/agents/:agentId/key', agentPath, async (context) => {
      const { agentId } = context.req.valid('param')
      return context.json(await disconnectAgent(database, context.var.user.id, agentId))
    })
}
