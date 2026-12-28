// One definition checks what comes in, keeps the answer in its promised shape, and writes the reference.
import type { Database } from '@tracker/database'
import type { z } from 'zod'
import type { Storage } from '../../file/storage.ts'
import type { Actor } from '../../mcp/actor.ts'
import { InputProblem, type Problem } from './answer-errors.ts'

export type Place = {
  database: Database
  address: string
  actor: { id: string | null; organizationId: string }
}

export type Caller = Place & {
  actor: Actor
  storage: Storage | null
  maxMegabytes: number
  request: Request
}

type Parts = { params: unknown; query: unknown; body: unknown }

type Facts = {
  method: 'get' | 'post' | 'patch' | 'delete'
  path: string
  name: string
  about: string
  group: string
  sendsFile?: 'image/*' | '*/*'
  takesFile?: true
}

type Shapes<Params, Query, Body, Answer> = {
  params?: Params
  query?: Query
  body?: Body
  answer?: Answer
}

export type Endpoint = Facts &
  Shapes<z.ZodType, z.ZodType, z.ZodType, z.ZodType> & {
    status: 200 | 201 | 204
    reply: (parts: Parts, caller: Caller) => Promise<unknown>
  }

type Definition<
  Params extends z.ZodType,
  Query extends z.ZodType,
  Body extends z.ZodType,
  Answer extends z.ZodType,
> = Facts &
  Shapes<Params, Query, Body, Answer> & {
    isNew?: true
    run: (
      request: Caller & {
        params: z.output<Params>
        query: z.output<Query>
        body: z.output<Body>
      },
    ) => Promise<z.input<Answer> | Response>
  }

export function defineEndpoint<
  Params extends z.ZodType = z.ZodUndefined,
  Query extends z.ZodType = z.ZodUndefined,
  Body extends z.ZodType = z.ZodUndefined,
  Answer extends z.ZodType = z.ZodVoid,
>({ run, isNew, ...described }: Definition<Params, Query, Body, Answer>): Endpoint {
  const { params, query, body, answer, sendsFile } = described

  async function reply(parts: Parts, caller: Caller) {
    const problems: Problem[] = []
    function read<Shape extends z.ZodType>(shape: Shape | undefined, value: unknown) {
      const result = shape?.safeParse(value)
      for (const { path, message } of result?.error?.issues ?? []) {
        problems.push({ field: path.join('.') || null, message })
      }
      return result?.data as z.output<Shape>
    }
    const request = {
      params: read(params, parts.params),
      query: read(query, parts.query),
      body: read(body, parts.body),
    }
    if (problems.length > 0) throw new InputProblem(problems)
    const result = await run({ ...caller, ...request })
    return result instanceof Response || !answer ? result : answer.parse(result)
  }

  const status = isNew ? 201 : answer || sendsFile ? 200 : 204
  return { ...described, status, reply }
}
