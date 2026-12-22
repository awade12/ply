import { zValidator } from '@hono/zod-validator'
import { createLabelInput, updateLabelInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { deleteLabel, updateLabel } from './change-label.ts'
import { createLabel } from './create-label.ts'

const labelPath = zValidator('param', z.object({ labelId: z.uuid() }))

export function createLabelRoutes(services: Services) {
  return new Hono()
    .use(requireUser(services))
    .post(
      '/workspaces/:organizationId/labels',
      zValidator('json', createLabelInput),
      async (context) => {
        const organizationId = context.req.param('organizationId')
        const input = context.req.valid('json')
        const { user } = context.var
        return context.json(
          await createLabel(services.database, user.id, organizationId, input),
          201,
        )
      },
    )
    .patch('/labels/:labelId', labelPath, zValidator('json', updateLabelInput), async (context) => {
      const { labelId } = context.req.valid('param')
      const input = context.req.valid('json')
      return context.json(await updateLabel(services.database, context.var.user.id, labelId, input))
    })
    .delete('/labels/:labelId', labelPath, async (context) => {
      const { labelId } = context.req.valid('param')
      return context.json(await deleteLabel(services.database, context.var.user.id, labelId))
    })
}
