import type { Api } from '@tracker/server/app'
import { type ClientRequestOptions, hc } from 'hono/client'

export const createClient = (address: string, options?: ClientRequestOptions) =>
  hc<Api>(`${address}/api`, options)

export type Client = ReturnType<typeof createClient>
