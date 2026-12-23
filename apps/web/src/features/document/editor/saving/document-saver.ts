// Sends one save at a time and names the version it started from, so a doc never overwrites itself.
import type { SaveDocumentInput } from '@tracker/contract'
import { ApiError } from '../../../../shared/api/client.ts'

export type Draft = Omit<SaveDocumentInput, 'version'>
export type SaveState = 'saved' | 'saving' | 'failed' | 'conflict'

type SaverOptions = {
  version: number
  send: (input: SaveDocumentInput) => Promise<{ version: number }>
  onSaved: (saved: SaveDocumentInput) => void
}

const pauseMilliseconds = 700
const retryMilliseconds = 5000
const conflictStatuses = [409, 423]

export function createDocumentSaver({ version, send, onSaved }: SaverOptions) {
  const listeners = new Set<() => void>()
  let state: SaveState = 'saved'
  let pending: Draft | undefined
  let isSending = false
  let timer: ReturnType<typeof setTimeout> | undefined

  function setState(next: SaveState) {
    state = next
    for (const listener of listeners) listener()
  }

  async function flush() {
    clearTimeout(timer)
    if (isSending || !pending || state === 'conflict') return
    const draft = pending
    pending = undefined
    isSending = true
    try {
      const saved = await send({ ...draft, version })
      version = saved.version
      onSaved({ ...draft, version })
      setState(pending ? 'saving' : 'saved')
    } catch (error) {
      pending ??= draft
      const isConflict = error instanceof ApiError && conflictStatuses.includes(error.status)
      setState(isConflict ? 'conflict' : 'failed')
      if (!isConflict) timer = setTimeout(flush, retryMilliseconds)
      return
    } finally {
      isSending = false
    }
    if (pending) await flush()
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    readState: () => state,
    isBehind: (latest: number) => state === 'saved' && !isSending && latest > version,
    change(draft: Draft) {
      pending = draft
      if (state === 'conflict') return
      setState('saving')
      clearTimeout(timer)
      timer = setTimeout(flush, pauseMilliseconds)
    },
    accept(latest: number) {
      version = latest
      pending = undefined
      setState('saved')
    },
    overwrite(latest: number) {
      version = latest
      setState('saving')
      return flush()
    },
    flush,
  }
}
