import { zValidator } from '@hono/zod-validator'
import { createTemplateInput, saveTemplateInput, updateTemplateInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireMember } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import {
  createTemplate,
  deleteTemplate,
  saveAsTemplate,
  updateTemplate,
} from './change-template.ts'
import { listTemplates } from './list-templates.ts'

const teamPath = zValidator('param', z.object({ teamId: z.uuid() }))
const issuePath = zValidator('param', z.object({ issueId: z.uuid() }))
const templatePath = zValidator('param', z.object({ templateId: z.uuid() }))

export function createTemplateRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/workspaces/:organizationId/templates', async (context) => {
      const organizationId = context.req.param('organizationId')
      const { id } = context.var.user
      await requireMember(database, organizationId, id)
      return context.json(await listTemplates(database, { id, organizationId }))
    })
    .post(
      '/teams/:teamId/templates',
      teamPath,
      zValidator('json', createTemplateInput),
      async (context) => {
        const { teamId } = context.req.valid('param')
        const input = context.req.valid('json')
        return context.json(await createTemplate(database, context.var.user.id, teamId, input), 201)
      },
    )
    .post(
      '/issues/:issueId/template',
      issuePath,
      zValidator('json', saveTemplateInput),
      async (context) => {
        const { issueId } = context.req.valid('param')
        const { name } = context.req.valid('json')
        return context.json(await saveAsTemplate(database, context.var.user.id, issueId, name), 201)
      },
    )
    .patch(
      '/templates/:templateId',
      templatePath,
      zValidator('json', updateTemplateInput),
      async (context) => {
        const { templateId } = context.req.valid('param')
        const input = context.req.valid('json')
        return context.json(await updateTemplate(database, context.var.user.id, templateId, input))
      },
    )
    .delete('/templates/:templateId', templatePath, async (context) => {
      const { templateId } = context.req.valid('param')
      await deleteTemplate(database, context.var.user.id, templateId)
      return context.json({ deleted: true })
    })
}
