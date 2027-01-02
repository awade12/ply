import { zValidator } from '@hono/zod-validator'
import { sql } from '@tracker/database'
import { Hono } from 'hono'
import { compress } from 'hono/compress'
import { HTTPException } from 'hono/http-exception'
import { secureHeaders } from 'hono/secure-headers'
import { z } from 'zod'
import { isInviteOnly } from './account/can-sign-up.ts'
import { createDeviceRoutes } from './account/device/routes.ts'
import { createPhoneRoutes } from './account/phone/routes.ts'
import { createAgentRoutes } from './agent/routes.ts'
import { createKeyRoutes } from './api-key/routes.ts'
import { createAssistantRoutes } from './assistant/routes.ts'
import { alwaysAsk } from './connection/allow-app.ts'
import { createConnectionRoutes } from './connection/routes.ts'
import { createCycleRoutes } from './cycle/routes.ts'
import { createDeletedWorkRoutes } from './deleted/routes.ts'
import { createDocumentRoutes } from './document/routes.ts'
import { createFileRoutes } from './file/routes.ts'
import { createImportRoutes } from './import/routes.ts'
import { createIssueRoutes } from './issue/routes.ts'
import { createLabelRoutes } from './label/routes.ts'
import { createLiveRoutes } from './live/routes.ts'
import { createMcpRoute } from './mcp/connection.ts'
import { createNotificationRoutes } from './notification/routes.ts'
import { createProjectRoutes } from './project/routes.ts'
import { createPublicApi } from './public-api/public-api.ts'
import { createRecapRoutes } from './recap/routes.ts'
import { createRoadmapRoutes } from './roadmap/routes.ts'
import { createSearchRoutes } from './search/routes.ts'
import type { Services } from './services.ts'
import { createSortRoutes } from './sort/routes.ts'
import { createTeamRoutes } from './team/routes.ts'
import { createTemplateRoutes } from './template/routes.ts'
import { createViewRoutes } from './view/routes.ts'
import { createWebRoutes } from './web-files.ts'
import { createWebhookRoutes } from './webhook/routes.ts'
import { createInviteRoutes } from './workspace/invite/routes.ts'
import { createMemberRoutes } from './workspace/member/routes.ts'
import { createWorkspaceRoutes } from './workspace/routes.ts'

function createApi(services: Services) {
  const { auth, database, environment, localLinks } = services
  return new Hono()
    .get('/health', async (context) => {
      await database.execute(sql`select 1`)
      return context.json({ status: 'ok' })
    })
    .get('/sign-in-options', (context) =>
      context.json({
        github: Boolean(environment.GITHUB_CLIENT_ID),
        inviteOnly: isInviteOnly(environment),
        phoneApp: true,
      }),
    )
    .post('/local-sign-in-link', zValidator('json', z.object({ email: z.email() })), (context) => {
      const { hostname } = new URL(context.req.url)
      return context.json({ link: localLinks.take(context.req.valid('json').email, hostname) })
    })
    .get('/auth/oauth2/authorize', (context) => auth.handler(alwaysAsk(context.req.raw)))
    .on(['GET', 'POST'], '/auth/*', (context) => auth.handler(context.req.raw))
    .route('/roadmaps', createRoadmapRoutes(services))
    .route('/live', createLiveRoutes(services))
    .route('/mcp', createMcpRoute(services))
    .route('/phone', createPhoneRoutes(services))
    .route('/', createDeviceRoutes(services))
    .route('/', createInviteRoutes(services))
    .route('/', createMemberRoutes(services))
    .route('/', createConnectionRoutes(services))
    .route('/', createKeyRoutes(services))
    .route('/', createAssistantRoutes(services))
    .route('/', createWebhookRoutes(services))
    .route('/', createTeamRoutes(services))
    .route('/', createWorkspaceRoutes(services))
    .route('/', createIssueRoutes(services))
    .route('/', createFileRoutes(services))
    .route('/', createSortRoutes(services))
    .route('/', createRecapRoutes(services))
    .route('/', createImportRoutes(services))
    .route('/', createLabelRoutes(services))
    .route('/', createViewRoutes(services))
    .route('/', createTemplateRoutes(services))
    .route('/', createCycleRoutes(services))
    .route('/', createProjectRoutes(services))
    .route('/', createDocumentRoutes(services))
    .route('/', createSearchRoutes(services))
    .route('/', createDeletedWorkRoutes(services))
    .route('/', createAgentRoutes(services))
    .route('/', createNotificationRoutes(services))
}

export function createApp(services: Services) {
  const app = new Hono()
  app.use(secureHeaders())
  app.use(compress())
  app.onError((error, context) => {
    if (error instanceof HTTPException) return context.json({ error: error.message }, error.status)
    console.error(error)
    return context.json({ error: 'Something went wrong' }, 500)
  })
  app.get('/.well-known/*', async (context) => {
    const found = await services.auth.handler(context.req.raw)
    return found.ok ? found : context.json({ error: 'Not found' }, 404)
  })
  app.route('/api/v1', createPublicApi(services))
  app.route('/api', createApi(services))
  app.all('/api/*', (context) => context.json({ error: 'Not found' }, 404))

  const root = services.environment.WEB_FOLDER
  if (root) app.route('/', createWebRoutes(root, services.environment.APP_URL))
  return app
}

export type Api = ReturnType<typeof createApi>
