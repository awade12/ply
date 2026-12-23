// Stands in for RustFS: it keeps what it was sent in memory and answers the few S3 requests Ply makes.
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

export async function startStorage() {
  const files = new Map<string, Buffer>()
  const buckets = new Set<string>()
  let isDown = false
  const server = createServer(async (request, response) => {
    const parts: Buffer[] = []
    for await (const part of request) parts.push(part)
    const [, bucket = '', key] = (request.url ?? '').split('/')
    const answer = (status: number, body?: Buffer, headers = {}) =>
      response.writeHead(status, headers).end(body)
    if (isDown) return answer(500)
    if (!request.headers.authorization?.startsWith('AWS4-HMAC-SHA256')) return answer(403)
    if (request.method === 'PUT') {
      if (key) files.set(key, Buffer.concat(parts))
      else buckets.add(bucket)
      return answer(200)
    }
    if (!key) return answer(buckets.has(bucket) ? 200 : 404)
    const found = files.get(key)
    if (request.method === 'DELETE') {
      files.delete(key)
      return answer(204)
    }
    if (!found) return answer(404)
    const [, from, to] = request.headers.range?.match(/^bytes=(\d+)-(\d*)$/) ?? []
    if (from === undefined) return answer(200, found, { 'content-length': found.length })
    const last = to ? Number(to) : found.length - 1
    const range = `bytes ${from}-${last}/${found.length}`
    return answer(206, found.subarray(Number(from), last + 1), { 'content-range': range })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return {
    url: `http://127.0.0.1:${port}`,
    files,
    breakDown: (isBroken: boolean) => {
      isDown = isBroken
    },
    stop: () => server.close(),
  }
}
