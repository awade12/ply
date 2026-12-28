import { zValidator } from '@hono/zod-validator'
import { isLogo, maxLogoBytes, sidebarLayout, updateWorkspaceInput } from '@tracker/contract'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { HTTPException } from 'hono/http-exception'
import { requireMember } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { changeSidebar } from './change-sidebar.ts'
import { changeWorkspace } from './change-workspace.ts'
import { listMembers } from './list-members.ts'
import { removeLogo, saveLogo } from './save-logo.ts'

const refuseLarge = bodyLimit({
  maxSize: maxLogoBytes,
  onError: () => {
    throw new HTTPException(413, { message: 'This logo is too large' })
  },
})

export function createWorkspaceRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .patch(
      '/workspaces/:organizationId',
      zValidator('json', updateWorkspaceInput),
      async (context) => {
        const organizationId = context.req.param('organizationId')
        const input = context.req.valid('json')
        await changeWorkspace(database, context.var.user.id, organizationId, input)
        return context.json({ saved: true })
      },
    )
    .put(
      '/workspaces/:organizationId/sidebar',
      zValidator('json', sidebarLayout),
      async (context) => {
        const organizationId = context.req.param('organizationId')
        const layout = context.req.valid('json')
        await changeSidebar(database, context.var.user.id, organizationId, layout)
        return context.json({ saved: true })
      },
    )
    .post('/workspaces/:organizationId/logo', refuseLarge, async (context) => {
      const bytes = new Uint8Array(await context.req.arrayBuffer())
      if (!isLogo(bytes)) {
        throw new HTTPException(422, { message: 'A logo is a PNG of 256 × 256 pixels' })
      }
      await saveLogo(database, context.var.user.id, context.req.param('organizationId'), bytes)
      return context.json({ saved: true }, 201)
    })
    .delete('/workspaces/:organizationId/logo', async (context) => {
      await removeLogo(database, context.var.user.id, context.req.param('organizationId'))
      return context.json({ saved: true })
    })
    .get('/workspaces/:organizationId/members', async (context) => {
      const organizationId = context.req.param('organizationId')
      const { id } = context.var.user
      await requireMember(database, organizationId, id)
      return context.json(await listMembers(database, { id, organizationId }))
    })
}
