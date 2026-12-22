// Every problem has the same shape. The code never changes, so scripts can rely on it. The message is for people.
import type { Context } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { ContentfulStatusCode } from 'hono/utils/http-status'

export type Problem = { field: string | null; message: string }

export class InputProblem extends Error {
  readonly problems: Problem[]

  constructor(problems: Problem[]) {
    super(
      problems.map(({ field, message }) => (field ? `${field}: ${message}` : message)).join('. '),
    )
    this.problems = problems
  }
}

export const errorCodes = new Map<number, string>([
  [400, 'invalid_input'],
  [401, 'invalid_key'],
  [403, 'not_allowed'],
  [404, 'not_found'],
  [409, 'conflict'],
  [413, 'too_large'],
  [422, 'not_possible'],
  [429, 'too_many_requests'],
  [500, 'server_error'],
])

function sendError(
  context: Context,
  status: ContentfulStatusCode,
  message: string,
  problems: Problem[] = [],
) {
  const code = errorCodes.get(status) ?? 'server_error'
  return context.json({ error: { code, message, problems } }, status)
}

export function answerError(error: Error, context: Context) {
  if (error instanceof InputProblem) return sendError(context, 400, error.message, error.problems)
  if (error instanceof HTTPException) return sendError(context, error.status, error.message)
  console.error(error)
  return sendError(context, 500, 'Something went wrong in Ply')
}
