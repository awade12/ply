import type { Api } from '@tracker/server/app'
import { type ClientResponse, hc } from 'hono/client'

export const api = hc<Api>(`${window.location.origin}/api`)

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Successful<Response> =
  Response extends ClientResponse<infer Body, infer Status, string>
    ? `${Status}` extends `4${string}` | `5${string}`
      ? never
      : Body
    : never

export async function readJson<Response extends ClientResponse<unknown>>(
  request: Promise<Response>,
): Promise<Successful<Response>> {
  const response = await request
  if (response.ok) return (await response.json()) as Successful<Response>
  const body = (await response.json().catch(() => null)) as { error?: unknown } | null
  const message = typeof body?.error === 'string' ? body.error : 'Something went wrong. Try again.'
  throw new ApiError(response.status, message)
}
