// The API other people build on. The app's own routes can change any day, but these only gain things.
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { HTTPException } from 'hono/http-exception'
import type { Services } from '../services.ts'
import { describeApi } from './describe-api.ts'
import { endpoints } from './endpoints.ts'
import { answerError } from './request/answer-errors.ts'
import { checkKey, type WithKey } from './request/check-key.ts'
import { limitRequests } from './request/limit-requests.ts'

const maxBodyBytes = 1024 * 1024

const refuseLarge = bodyLimit({
  maxSize: maxBodyBytes,
  onError: () => {
    throw new HTTPException(413, { message: 'A request can be up to 1 MB' })
  },
})

async function readBody(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    throw new HTTPException(400, { message: 'Send the details as JSON' })
  }
}

export function createPublicApi(services: Services, limit?: number) {
  const { database, environment, storage } = services
  const address = environment.APP_URL
  const reference = describeApi(address)
  const api = new Hono<WithKey>()
  api.onError(answerError)
  api.get('/openapi.json', (context) => context.json(reference))
  api.use(checkKey(services), limitRequests(limit))

  for (const { method, path, status, body, reply, takesFile } of endpoints) {
    const route = path.replaceAll(/\{(\w+)\}/g, ':$1')
    if (!takesFile) api.on(method.toUpperCase(), route, refuseLarge)
    api.on(method.toUpperCase(), route, async (context) => {
      const parts = {
        params: context.req.param(),
        query: context.req.query(),
        body: body ? await readBody(context.req.raw) : undefined,
      }
      const result = await reply(parts, {
        database,
        storage,
        address,
        actor: context.var.actor,
        maxMegabytes: environment.MAX_FILE_MB,
        request: context.req.raw,
      })
      if (result instanceof Response) return result
      return status === 204 ? context.body(null, 204) : context.json(result, status)
    })
  }

  api.all('*', () => {
    throw new HTTPException(404, { message: 'There is nothing at this address' })
  })
  return api
}
