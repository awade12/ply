// Pictures in docs belong to a project. Pictures in issues belong to a team, because an issue may have no project.
// A workspace has one picture, its logo, which workspace/save-logo.ts keeps.
import { zValidator } from '@hono/zod-validator'
import { isImageType, maxImageBytes } from '@tracker/contract'
import { image } from '@tracker/database'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { requireImage, requireProject, requireTeam } from '../../account/access.ts'
import { requireUser } from '../../account/session.ts'
import type { Services } from '../../services.ts'

const projectPath = zValidator('param', z.object({ projectId: z.uuid() }))
const teamPath = zValidator('param', z.object({ teamId: z.uuid() }))
const imagePath = zValidator('param', z.object({ imageId: z.uuid() }))

const refuseLarge = bodyLimit({
  maxSize: maxImageBytes,
  onError: () => {
    throw new HTTPException(413, { message: 'Images can be up to 10 MB' })
  },
})

async function readImage(request: Request) {
  const type = request.headers.get('content-type') ?? ''
  if (!isImageType(type)) {
    throw new HTTPException(415, { message: 'Use a PNG, JPEG, GIF, WebP or AVIF image' })
  }
  const bytes = new Uint8Array(await request.arrayBuffer())
  if (bytes.length === 0) throw new HTTPException(422, { message: 'This image is empty' })
  return { type, bytes }
}

export function createImageRoutes(services: Services) {
  const { database } = services

  async function saveImage(values: typeof image.$inferInsert) {
    const [created] = await database.insert(image).values(values).returning({ id: image.id })
    if (!created) throw new Error('The image was not saved')
    return created
  }

  return new Hono()
    .use(requireUser(services))
    .post('/projects/:projectId/images', projectPath, refuseLarge, async (context) => {
      const { projectId } = context.req.valid('param')
      const uploaderId = context.var.user.id
      await requireProject(database, projectId, uploaderId)
      const file = await readImage(context.req.raw)
      return context.json(await saveImage({ projectId, uploaderId, ...file }), 201)
    })
    .post('/teams/:teamId/images', teamPath, refuseLarge, async (context) => {
      const { teamId } = context.req.valid('param')
      const uploaderId = context.var.user.id
      await requireTeam(database, teamId, uploaderId)
      const file = await readImage(context.req.raw)
      return context.json(await saveImage({ teamId, uploaderId, ...file }), 201)
    })
    .get('/images/:imageId', imagePath, async (context) => {
      const { imageId } = context.req.valid('param')
      const { image: found } = await requireImage(database, imageId, context.var.user.id)
      return context.body(found.bytes, 200, {
        'content-type': found.type,
        'cache-control': 'private, max-age=31536000, immutable',
        'content-security-policy': "default-src 'none'; sandbox",
      })
    })
}
