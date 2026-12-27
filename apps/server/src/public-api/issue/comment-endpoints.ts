import { commentInput, reactionInput } from '@tracker/contract'
import { and, asc, type Database, eq, event, gt } from '@tracker/database'
import { z } from 'zod'
import { notFound, requireIssue } from '../../account/access.ts'
import { addComment } from '../../issue/comment/add-comment.ts'
import { deleteComment, editComment, restoreComment } from '../../issue/comment/change-comment.ts'
import { isShown } from '../../issue/comment/deleted-comments.ts'
import { changeReaction } from '../../issue/comment/reactions.ts'
import { defineEndpoint } from '../request/endpoint.ts'
import { cutPage, listOf, paging } from '../request/shapes.ts'
import { commentId, commentShape, showComments } from './comment-shape.ts'
import { findIssueId, issueParams } from './issue-endpoints.ts'

const group = 'Comments'
const params = z.object({ comment: commentId })
const body = z.strictObject(commentInput.shape)

const isComment = and(eq(event.kind, 'commented'), isShown)

async function readComment(database: Database, wantedId: number) {
  const rows = await database
    .select()
    .from(event)
    .where(and(eq(event.id, wantedId), isComment))
  const [found] = await showComments(database, rows)
  if (!found) throw notFound()
  return found
}

export const commentEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/issues/{issue}/comments',
    name: 'listComments',
    about: 'Lists an issue’s comments, oldest first',
    group,
    params: issueParams,
    query: z.strictObject({ ...paging, cursor: commentId.optional() }),
    answer: listOf(commentShape),
    run: async ({ params: { issue }, query: { limit, cursor }, ...caller }) => {
      const issueId = await findIssueId(caller, issue)
      await requireIssue(caller.database, issueId, caller.actor.id)
      const isNext = cursor ? gt(event.id, Number(cursor)) : undefined
      const rows = await caller.database
        .select()
        .from(event)
        .where(and(eq(event.issueId, issueId), isComment, isNext))
        .orderBy(asc(event.id))
        .limit(limit + 1)
      const { data, nextCursor } = cutPage(rows, limit, (row) => String(row.id))
      return { data: await showComments(caller.database, data), nextCursor }
    },
  }),
  defineEndpoint({
    method: 'post',
    path: '/issues/{issue}/comments',
    name: 'createComment',
    about: 'Adds a comment',
    group,
    params: issueParams,
    body,
    answer: commentShape,
    isNew: true,
    run: async ({ params: { issue }, body: { text }, ...caller }) => {
      const issueId = await findIssueId(caller, issue)
      const createdId = await addComment(caller.database, caller.actor.id, issueId, text)
      return readComment(caller.database, createdId)
    },
  }),
  defineEndpoint({
    method: 'patch',
    path: '/comments/{comment}',
    name: 'updateComment',
    about: 'Changes one of your own comments',
    group,
    params,
    body,
    answer: commentShape,
    run: async ({ params: { comment }, body: { text }, database, actor }) => {
      await editComment(database, actor.id, Number(comment), text)
      return readComment(database, Number(comment))
    },
  }),
  defineEndpoint({
    method: 'delete',
    path: '/comments/{comment}',
    name: 'deleteComment',
    about: 'Deletes one of your own comments. It can be restored for a day',
    group,
    params,
    run: ({ params: { comment }, database, actor }) =>
      deleteComment(database, actor.id, Number(comment)),
  }),
  defineEndpoint({
    method: 'post',
    path: '/comments/{comment}/restore',
    name: 'restoreComment',
    about: 'Brings back a comment you deleted',
    group,
    params,
    answer: commentShape,
    run: async ({ params: { comment }, database, actor }) => {
      await restoreComment(database, actor.id, Number(comment))
      return readComment(database, Number(comment))
    },
  }),
  defineEndpoint({
    method: 'post',
    path: '/comments/{comment}/reactions',
    name: 'addReaction',
    about: 'Reacts to a comment',
    group,
    params,
    body: z.strictObject(reactionInput.shape),
    answer: commentShape,
    run: async ({ params: { comment }, body: { name }, database, actor }) => {
      await changeReaction(database, actor.id, { commentId: Number(comment), name, isOn: true })
      return readComment(database, Number(comment))
    },
  }),
  defineEndpoint({
    method: 'delete',
    path: '/comments/{comment}/reactions/{name}',
    name: 'removeReaction',
    about: 'Takes back your reaction',
    group,
    params: params.extend(reactionInput.shape),
    run: ({ params: { comment, name }, database, actor }) =>
      changeReaction(database, actor.id, { commentId: Number(comment), name, isOn: false }),
  }),
]
