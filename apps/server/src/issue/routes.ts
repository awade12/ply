import { zValidator } from '@hono/zod-validator'
import {
  changeIssuesInput,
  passIssueInput,
  sendIssueInput,
  updateIssueInput,
} from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireMember, requireProject, requireTeam } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { changeIssues } from './change/change-issues.ts'
import { createIssue } from './change/create-issue.ts'
import { passIssue } from './change/pass-issue.ts'
import { updateIssue } from './change/update-issue.ts'
import { createCommentRoutes } from './comment/routes.ts'
import { countWaiting } from './read/count-waiting.ts'
import { listIssues, listProjectIssues } from './read/list-issues.ts'
import { listMoves } from './read/list-moves.ts'
import { loadIssue } from './read/load-issue.ts'

const teamPath = zValidator('param', z.object({ teamId: z.uuid() }))
const issuePath = zValidator('param', z.object({ issueId: z.uuid() }))
const projectPath = zValidator('param', z.object({ projectId: z.uuid() }))
const numberPath = zValidator(
  'param',
  z.object({ teamId: z.uuid(), number: z.coerce.number().int().positive().max(2_147_483_647) }),
)

function createReadRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/teams/:teamId/issues', teamPath, async (context) => {
      const { teamId } = context.req.valid('param')
      await requireTeam(database, teamId, context.var.user.id)
      return context.json(await listIssues(database, context.var.user.id, teamId))
    })
    .get('/teams/:teamId/issues/:number', numberPath, async (context) => {
      const { teamId, number } = context.req.valid('param')
      const { id } = context.var.user
      const { organizationId } = await requireTeam(database, teamId, id)
      return context.json(await loadIssue(database, { id, organizationId }, teamId, number))
    })
    .get('/projects/:projectId/issues', projectPath, async (context) => {
      const { projectId } = context.req.valid('param')
      await requireProject(database, projectId, context.var.user.id)
      return context.json(await listProjectIssues(database, context.var.user.id, projectId))
    })
    .get('/moves/:organizationId', async (context) => {
      const organizationId = context.req.param('organizationId')
      const userId = context.var.user.id
      await requireMember(database, organizationId, userId)
      return context.json(await listMoves(database, organizationId, userId))
    })
    .get('/moves/:organizationId/counts', async (context) => {
      const organizationId = context.req.param('organizationId')
      const { id } = context.var.user
      await requireMember(database, organizationId, id)
      return context.json(await countWaiting(database, { id, organizationId }))
    })
}

export function createIssueRoutes(services: Services) {
  const { database } = services
  return createReadRoutes(services)
    .post(
      '/teams/:teamId/issues',
      teamPath,
      zValidator('json', sendIssueInput),
      async (context) => {
        const { teamId } = context.req.valid('param')
        const { id, ...input } = context.req.valid('json')
        const actorId = context.var.user.id
        return context.json(await createIssue(database, actorId, teamId, input, { id }), 201)
      },
    )
    .post('/issues/change', zValidator('json', changeIssuesInput), async (context) => {
      await changeIssues(database, context.var.user.id, context.req.valid('json'))
      return context.json({ saved: true })
    })
    .patch('/issues/:issueId', issuePath, zValidator('json', updateIssueInput), async (context) => {
      const { issueId } = context.req.valid('param')
      const input = context.req.valid('json')
      return context.json(await updateIssue(database, context.var.user.id, issueId, input))
    })
    .post(
      '/issues/:issueId/pass',
      issuePath,
      zValidator('json', passIssueInput),
      async (context) => {
        const { issueId } = context.req.valid('param')
        const input = context.req.valid('json')
        return context.json(await passIssue(database, context.var.user.id, issueId, input))
      },
    )
    .route('/', createCommentRoutes(services))
}
