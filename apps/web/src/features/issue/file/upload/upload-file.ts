// XMLHttpRequest because fetch can't say how much of a file has been sent.
import { ApiError } from '../../../../shared/api/client.ts'

const tooLarge = 413

function readProblem({ status, response }: XMLHttpRequest) {
  const isKnown = typeof response?.error === 'string'
  if (isKnown) return new ApiError(status, response.error)
  const message =
    status === tooLarge
      ? 'This file is too large for the server in front of Ply'
      : 'This file didn’t arrive. Try again.'
  return new ApiError(status, message)
}

export function uploadFile(issueId: string, file: File, onProgress: (share: number) => void) {
  const request = new XMLHttpRequest()
  const done = new Promise<void>((resolve, reject) => {
    request.upload.onprogress = ({ loaded, total }) => onProgress(loaded / total)
    request.onload = () => (request.status === 201 ? resolve() : reject(readProblem(request)))
    request.onerror = () => reject(readProblem(request))
    request.onabort = () => resolve()
  })
  request.open('POST', `/api/issues/${issueId}/files?name=${encodeURIComponent(file.name)}`)
  request.responseType = 'json'
  request.setRequestHeader('content-type', file.type || 'application/octet-stream')
  request.send(file)
  return { done, stop: () => request.abort() }
}
