import { reactionInput } from '@tracker/contract'
import type { Database, event } from '@tracker/database'
import { z } from 'zod'
import { listReactions } from '../../issue/comment/reactions.ts'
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
    reactions: z.array(z.object({ ...reactionInput.shape, personIds: z.array(personId) })),
  })
  .meta({ id: 'Comment' })

type Row = typeof event.$inferSelect

export async function showComments(
  database: Database,
  rows: Row[],
): Promise<z.input<typeof commentShape>[]> {
  const reactions = await listReactions(
    database,
    rows.map(({ id }) => id),
  )
  return rows.map((row) => {
    const { text, editedAt } = row.detail
    return {
      id: String(row.id),
      issueId: String(row.issueId),
      authorId: row.actorId,
      through: row.through,
      text: String(text),
      createdAt: formatMoment(row.createdAt),
      editedAt: typeof editedAt === 'string' ? editedAt : null,
      reactions: reactions.get(row.id) ?? [],
    }
  })
}
