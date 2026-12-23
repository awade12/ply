// Files are sent one after another, and leaving the issue doesn't stop them.
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { fileOptionsQuery } from '../file-queries.ts'
import { uploadFile } from './upload-file.ts'

const megabyte = 1024 * 1024

export type Upload = {
  id: string
  issueId: string
  name: string
  share: number
  problem?: string
}

export function useUploads(issueId: string) {
  const queryClient = useQueryClient()
  const { data: options } = useQuery(fileOptionsQuery)
  const maxMegabytes = options?.maxMegabytes ?? null
  const [uploads, setUploads] = useState<Upload[]>([])
  const stops = useRef(new Map<string, () => void>())
  const line = useRef(Promise.resolve())

  const change = (id: string, next: Partial<Upload>) =>
    setUploads((all) => all.map((each) => (each.id === id ? { ...each, ...next } : each)))

  function drop(id: string) {
    stops.current.get(id)?.()
    stops.current.delete(id)
    setUploads((all) => all.filter((each) => each.id !== id))
  }

  async function send(id: string, file: File) {
    if (!stops.current.has(id)) return
    try {
      const { done, stop } = uploadFile(issueId, file, (share) => change(id, { share }))
      stops.current.set(id, stop)
      await done
      await queryClient.invalidateQueries({ queryKey: ['issue'] })
      drop(id)
    } catch (error) {
      change(id, { problem: error instanceof Error ? error.message : 'This file didn’t arrive' })
    }
  }

  function add(files: File[]) {
    if (!maxMegabytes) return
    for (const file of files) {
      const id = crypto.randomUUID()
      const isLarge = file.size > maxMegabytes * megabyte
      const problem = isLarge
        ? `Files can be up to ${maxMegabytes} MB`
        : file.size === 0
          ? 'This file is empty'
          : undefined
      setUploads((all) => [...all, { id, issueId, name: file.name, share: 0, problem }])
      if (problem) continue
      stops.current.set(id, () => undefined)
      line.current = line.current.then(() => send(id, file))
    }
  }

  return {
    isReady: maxMegabytes !== null,
    list: uploads.filter((upload) => upload.issueId === issueId),
    add,
    drop,
  }
}

export type Uploads = ReturnType<typeof useUploads>
