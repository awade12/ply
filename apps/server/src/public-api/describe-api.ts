// Writes the reference other tools read (OpenAPI 3.1) from the same definitions that answer requests.
import { z } from 'zod'
import { messages } from '../webhook/message/message-shapes.ts'
import { endpoints } from './endpoints.ts'
import { errorCodes } from './request/answer-errors.ts'
import type { Endpoint } from './request/endpoint.ts'

type Schema = Record<string, unknown>
type Way = 'input' | 'output'

const problemShape = z
  .object({
    error: z.object({
      code: z.enum([...errorCodes.values()]),
      message: z.string(),
      problems: z.array(z.object({ field: z.string().nullable(), message: z.string() })),
    }),
  })
  .meta({ id: 'Problem' })

export function describeApi(address: string) {
  const schemas: Record<string, Schema> = {}

  function describeShape(shape: z.ZodType, io: Way): Schema {
    const { $defs, properties } = z.toJSONSchema(z.object({ shape }), {
      io,
      override: ({ jsonSchema }) => {
        delete jsonSchema.id
      },
    })
    const point = (value: unknown): Schema =>
      JSON.parse(JSON.stringify(value).replaceAll('#/$defs/', '#/components/schemas/'))
    for (const [name, schema] of Object.entries($defs ?? {})) schemas[name] = point(schema)
    return point(properties?.shape)
  }

  function describeParameters(shape: z.ZodType | undefined, place: 'path' | 'query') {
    if (!shape) return []
    const { properties = {}, required = [] } = z.toJSONSchema(shape, { io: 'input' })
    return Object.entries(properties).map(([name, schema]) => ({
      name,
      in: place,
      required: place === 'path' || required.includes(name),
      schema,
    }))
  }

  const json = (schema: Schema) => ({ 'application/json': { schema } })

  function describeAnswer({ status, answer, sendsFile }: Endpoint) {
    if (sendsFile) return { [status]: { description: 'The file', content: { [sendsFile]: {} } } }
    if (!answer) return { [status]: { description: 'Done' } }
    return { [status]: { description: 'Done', content: json(describeShape(answer, 'output')) } }
  }

  const problem = { description: 'A problem', content: json(describeShape(problemShape, 'output')) }
  const paths: Record<string, Schema> = {}
  for (const endpoint of endpoints) {
    const { method, path, name, about, group, params, query, body, takesFile } = endpoint
    paths[path] = {
      ...paths[path],
      [method]: {
        operationId: name,
        summary: about,
        tags: [group],
        parameters: [...describeParameters(params, 'path'), ...describeParameters(query, 'query')],
        ...(body && {
          requestBody: { required: true, content: json(describeShape(body, 'input')) },
        }),
        ...(takesFile && {
          requestBody: {
            required: true,
            description: 'The file itself',
            content: { '*/*': {} },
          },
        }),
        responses: { ...describeAnswer(endpoint), default: problem },
      },
    }
  }
  const webhooks = Object.fromEntries(
    messages.map(({ type, about, shape }) => [
      type,
      {
        post: {
          summary: about,
          requestBody: { required: true, content: json(describeShape(shape, 'output')) },
          responses: { '2XX': { description: 'Any 2xx status says it arrived' } },
        },
      },
    ]),
  )
  return {
    openapi: '3.1.0',
    info: { title: 'Ply API', version: '1' },
    servers: [{ url: new URL('/api/v1', address).href }],
    security: [{ key: [] }],
    paths,
    webhooks,
    components: { schemas, securitySchemes: { key: { type: 'http', scheme: 'bearer' } } },
  }
}
