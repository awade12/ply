// Files live in RustFS, or anything else that speaks S3. Only this server talks to it, so it needs no public address.
// The bucket is made on first use, and tried again later if storage wasn't up yet.
import { AwsClient } from 'aws4fetch'
import { HTTPException } from 'hono/http-exception'
import type { Environment } from '../environment.ts'

export type FileBody = ReadableStream<Uint8Array> | Uint8Array<ArrayBuffer>

const outOfReach = 'Files can’t be reached right now. Try again in a moment'

export function createStorage(environment: Environment) {
  const { STORAGE_URL, STORAGE_ACCESS_KEY, STORAGE_SECRET_KEY } = environment
  if (!STORAGE_URL || !STORAGE_ACCESS_KEY || !STORAGE_SECRET_KEY) return null
  const client = new AwsClient({
    accessKeyId: STORAGE_ACCESS_KEY,
    secretAccessKey: STORAGE_SECRET_KEY,
    region: environment.STORAGE_REGION,
    service: 's3',
    retries: 0,
  })
  const bucket = `${STORAGE_URL.replace(/\/+$/, '')}/${environment.STORAGE_BUCKET}`
  let ready: Promise<void> | undefined

  async function ask(address: string, init: RequestInit, expected: number[]) {
    const response = await client.fetch(address, init).catch((error) => {
      console.error('Storage did not answer', error)
      throw new HTTPException(503, { message: outOfReach })
    })
    if (expected.includes(response.status)) return response
    const reason = await response.text()
    console.error(`Storage answered ${init.method} with ${response.status}`, reason.slice(0, 500))
    throw new HTTPException(503, { message: outOfReach })
  }

  async function findBucket() {
    const found = await ask(bucket, { method: 'HEAD' }, [200, 404])
    if (found.status === 404) await ask(bucket, { method: 'PUT' }, [200, 409])
  }

  function prepare() {
    ready ??= findBucket().catch((error) => {
      ready = undefined
      throw error
    })
    return ready
  }

  return {
    prepare,
    async save(id: string, body: FileBody, size: number) {
      await prepare()
      const headers = { 'content-length': String(size) }
      const init = { method: 'PUT', headers, body, duplex: 'half' }
      await ask(`${bucket}/${id}`, init, [200])
    },
    async open(id: string, range?: string) {
      const headers = range ? { range } : undefined
      const found = await ask(`${bucket}/${id}`, { method: 'GET', headers }, [200, 206, 404, 416])
      if (found.status !== 404) return found
      throw new HTTPException(404, { message: 'This file is missing from storage' })
    },
    async remove(id: string) {
      await ask(`${bucket}/${id}`, { method: 'DELETE' }, [200, 204, 404])
    },
  }
}

export type Storage = NonNullable<ReturnType<typeof createStorage>>
