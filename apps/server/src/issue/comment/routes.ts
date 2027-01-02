import { zValidator } from '@hono/zod-validator'
import { commentInput, reactionInput, sendCommentInput } from '@tracker/contract'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireUser } from '../../account/session.ts'
import type { Services } from '../../services.ts'
import { markMentionDone } from '../mention/save-mentions.ts'
import { addComment } from './add-comment.ts'
import { deleteComment, editComment, restoreComment } from './change-comment.ts'
import { changeReaction } from './reactions.ts'

const issuePath = zValidator('param', z.object({ issueId: z.uuid() }))
const commentPath = zValidator('param', z.object({ commentId: z.coerce.number().int().positive() }))
const reactionPath = zValidator(
  'param',
  z.object({ commentId: z.coerce.number().int().positive(), ...reactionInput.shape }),
)
const comment = zValidator('json', commentInput)
const sentComment = zValidator('json', sendCommentInput)

export function createCommentRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .post('/issues/:issueId/comments', issuePath, sentComment, async (context) => {
      const { issueId } = context.req.valid('param')
      const { text, key } = context.req.valid('json')
      await addComment(database, context.var.user.id, issueId, text, key)
      return context.json({ saved: true }, 201)
    })
    .patch('/comments/:commentId', commentPath, comment, async (context) => {
      const { commentId } = context.req.valid('param')
      await editComment(database, context.var.user.id, commentId, context.req.valid('json').text)
      return context.json({ saved: true })
    })
    .delete('/comments/:commentId', commentPath, async (context) => {
      await deleteComment(database, context.var.user.id, context.req.valid('param').commentId)
      return context.json({ deleted: true })
    })
    .post('/comments/:commentId/restore', commentPath, async (context) => {
      await restoreComment(database, context.var.user.id, context.req.valid('param').commentId)
      return context.json({ restored: true })
    })
    .post('/comments/:commentId/done', commentPath, async (context) => {
      const { commentId } = context.req.valid('param')
      await markMentionDone(database, context.var.user.id, commentId)
      return context.json({ saved: true })
    })
    .put('/comments/:commentId/reactions/:name', reactionPath, async (context) => {
      const reaction = context.req.valid('param')
      await changeReaction(database, context.var.user.id, { ...reaction, isOn: true })
      return context.json({ saved: true })
    })
    .delete('/comments/:commentId/reactions/:name', reactionPath, async (context) => {
      const reaction = context.req.valid('param')
      await changeReaction(database, context.var.user.id, { ...reaction, isOn: false })
      return context.json({ saved: true })
    })
}
