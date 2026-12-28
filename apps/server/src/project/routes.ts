import { zValidator } from '@hono/zod-validator'
import { createProjectInput, updateProjectInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireMember } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { createProject, updateProject } from './change-project.ts'
import { listProjects } from './list-projects.ts'

const projectPath = zValidator('param', z.object({ projectId: z.uuid() }))

export function createProjectRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/workspaces/:organizationId/projects', async (context) => {
      const organizationId = context.req.param('organizationId')
      const { id } = context.var.user
      await requireMember(database, organizationId, id)
      return context.json(await listProjects(database, { id, organizationId }))
    })
    .post(
      '/workspaces/:organizationId/projects',
      zValidator('json', createProjectInput),
      async (context) => {
        const organizationId = context.req.param('organizationId')
        const input = context.req.valid('json')
        const created = await createProject(database, context.var.user.id, organizationId, input)
        return context.json(created, 201)
      },
    )
    .patch(
      '/projects/:projectId',
      projectPath,
      zValidator('json', updateProjectInput),
      async (context) => {
        const { projectId } = context.req.valid('param')
        const input = context.req.valid('json')
        return context.json(await updateProject(database, context.var.user.id, projectId, input))
      },
    )
}
