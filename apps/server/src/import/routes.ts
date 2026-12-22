import { zValidator } from '@hono/zod-validator'
import { importIssuesInput, importWaitsInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { importIssues } from './import-issues.ts'
import { importWaits } from './import-waits.ts'

export function createImportRoutes(services: Services) {
  return new Hono()
    .use(requireUser(services))
    .post(
      '/teams/:teamId/import',
      zValidator('param', z.object({ teamId: z.uuid() })),
      zValidator('json', importIssuesInput),
      async (context) => {
        const { teamId } = context.req.valid('param')
        const input = context.req.valid('json')
        return context.json(
          await importIssues(services.database, context.var.user.id, teamId, input),
          201,
        )
      },
    )
    .post(
      '/workspaces/:organizationId/import/waits',
      zValidator('param', z.object({ organizationId: z.string().min(1) })),
      zValidator('json', importWaitsInput),
      async (context) => {
        const { organizationId } = context.req.valid('param')
        const input = context.req.valid('json')
        return context.json(
          await importWaits(services.database, context.var.user.id, organizationId, input),
          201,
        )
      },
    )
}
