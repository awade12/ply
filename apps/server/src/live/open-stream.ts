// Proxies like to hold small responses back, to compress them or send them all at once. News has to arrive right away.
// nginx reads X-Accel-Buffering. Traefik waits for 1024 bytes unless a response names its encoding.
import type { Context } from 'hono'
import { streamSSE } from 'hono/streaming'

export function openStream(context: Context, write: Parameters<typeof streamSSE>[1]) {
  context.header('X-Accel-Buffering', 'no')
  context.header('Content-Encoding', 'identity')
  return streamSSE(context, write)
}
