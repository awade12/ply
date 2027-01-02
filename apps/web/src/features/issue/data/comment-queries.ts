import { readJson } from '@tracker/client'
import type { ReactionName } from '@tracker/contract'
import { api } from '../../../shared/api/client.ts'

const findComment = (commentId: number) => ({ param: { commentId: String(commentId) } })

export const addComment = (issueId: string, text: string) =>
  readJson(api.issues[':issueId'].comments.$post({ param: { issueId }, json: { text } }))

export const editComment = (commentId: number, text: string) =>
  readJson(api.comments[':commentId'].$patch({ ...findComment(commentId), json: { text } }))

export const deleteComment = (commentId: number) =>
  readJson(api.comments[':commentId'].$delete(findComment(commentId)))

export const finishMention = (commentId: number) =>
  readJson(api.comments[':commentId'].done.$post(findComment(commentId)))

export const restoreComment = (commentId: number) =>
  readJson(api.comments[':commentId'].restore.$post(findComment(commentId)))

export function changeReaction(commentId: number, name: ReactionName, isOn: boolean) {
  const route = api.comments[':commentId'].reactions[':name']
  const place = { param: { commentId: String(commentId), name } }
  return readJson(isOn ? route.$put(place) : route.$delete(place))
}
