import type { event } from '@tracker/database'
import { z } from 'zod'
import { formatMoment, id, moment, personId } from '../request/shapes.ts'

export const commentId = z.string().regex(/^\d{1,15}$/, 'Use the id of a comment')

export const commentShape = z
  .object({
    id: commentId,
    issueId: id,
    authorId: personId.nullable(),
    through: z.string().nullable().describe('The app or key that wrote it for its author'),
    text: z.string().describe('Markdown. A mention looks like [@Theo](person:their-id)'),
    createdAt: moment,
    editedAt: moment.nullable(),
  })
  .meta({ id: 'Comment' })

export function showComment(row: typeof event.$inferSelect): z.input<typeof commentShape> {
  const { text, editedAt } = row.detail
  return {
    id: String(row.id),
    issueId: String(row.issueId),
    authorId: row.actorId,
    through: row.through,
    text: String(text),
    createdAt: formatMoment(row.createdAt),
    editedAt: typeof editedAt === 'string' ? editedAt : null,
  }
}
