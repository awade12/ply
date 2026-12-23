import { queryOptions } from '@tanstack/react-query'
import { api, readJson } from '../../../shared/api/client.ts'
import type { IssueDetail } from '../data/issue-queries.ts'

export type IssueFile = IssueDetail['files'][number]

export const fileOptionsQuery = queryOptions({
  queryKey: ['file-options'],
  queryFn: () => readJson(api['file-options'].$get()),
  staleTime: Number.POSITIVE_INFINITY,
})

export const removeFile = (fileId: string) =>
  readJson(api.files[':fileId'].$delete({ param: { fileId } }))

export const restoreFile = (fileId: string) =>
  readJson(api.files[':fileId'].restore.$post({ param: { fileId } }))

export const findAddress = (fileId: string) => `/api/files/${fileId}`

export const findDownload = (fileId: string) => `${findAddress(fileId)}?download`

const shownTypes = {
  picture: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif'],
  video: ['video/mp4', 'video/quicktime', 'video/webm'],
  page: ['application/pdf', 'text/plain', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/ogg'],
}

export function findKind(type: string) {
  if (shownTypes.picture.includes(type)) return 'picture'
  if (shownTypes.video.includes(type)) return 'video'
  return shownTypes.page.includes(type) ? 'page' : 'other'
}
