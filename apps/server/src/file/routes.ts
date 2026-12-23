import { zValidator } from '@hono/zod-validator'
import { addFileInput } from '@tracker/contract'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { requireFile } from '../account/access.ts'
import { requireUser } from '../account/session.ts'
import type { Services } from '../services.ts'
import { addFile, removeFile, requireStorage, restoreFile } from './issue-files.ts'
import { sendFile } from './send-file.ts'

const megabyte = 1024 * 1024

const issuePath = zValidator('param', z.object({ issueId: z.uuid() }))
const filePath = zValidator('param', z.object({ fileId: z.uuid() }))

export function readUpload({ headers, body }: Request, maxMegabytes: number) {
  const size = Number(headers.get('content-length'))
  if (!body || !(size > 0)) throw new HTTPException(422, { message: 'This file is empty' })
  if (size > maxMegabytes * megabyte) {
    throw new HTTPException(413, { message: `Files can be up to ${maxMegabytes} MB` })
  }
  return { type: headers.get('content-type') ?? '', size, body }
}

export function createFileRoutes(services: Services) {
  const { database, environment, storage } = services
  return new Hono()
    .use(requireUser(services))
    .get('/file-options', (context) =>
      context.json({ maxMegabytes: storage ? environment.MAX_FILE_MB : null }),
    )
    .post(
      '/issues/:issueId/files',
      issuePath,
      zValidator('query', addFileInput),
      async (context) => {
        const { issueId } = context.req.valid('param')
        const { name } = context.req.valid('query')
        const upload = readUpload(context.req.raw, environment.MAX_FILE_MB)
        const file = { name, ...upload }
        return context.json(await addFile(services, context.var.user.id, issueId, file), 201)
      },
    )
    .get('/files/:fileId', filePath, async (context) => {
      const { fileId } = context.req.valid('param')
      const { file } = await requireFile(database, fileId, context.var.user.id)
      const isDownload = context.req.query('download') !== undefined
      const range = context.req.header('range')
      return sendFile(requireStorage(storage), file, { range, isDownload })
    })
    .delete('/files/:fileId', filePath, async (context) => {
      await removeFile(database, context.var.user.id, context.req.valid('param').fileId)
      return context.json({ saved: true })
    })
    .post('/files/:fileId/restore', filePath, async (context) => {
      await restoreFile(database, context.var.user.id, context.req.valid('param').fileId)
      return context.json({ saved: true })
    })
}
