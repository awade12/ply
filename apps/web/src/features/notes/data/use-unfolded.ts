// Each device remembers which pages are unfolded. Opening a page unfolds the ones around it.
import { useEffect, useState } from 'react'
import { z } from 'zod'

const ids = z.array(z.string()).catch([])
const read = (key: string) => new Set(ids.parse(JSON.parse(localStorage.getItem(key) ?? '[]')))

export function useUnfolded(workspaceId: string, around: string[]) {
  const key = `unfolded-pages:${workspaceId}`
  const [unfolded, setUnfolded] = useState(() => read(key))
  const needed = around.join()

  useEffect(() => {
    if (needed) setUnfolded((current) => new Set([...current, ...needed.split(',')]))
  }, [needed])

  useEffect(() => localStorage.setItem(key, JSON.stringify([...unfolded])), [key, unfolded])

  return {
    isUnfolded: (id: string) => unfolded.has(id),
    unfold: (id: string) => setUnfolded((current) => new Set([...current, id])),
    toggle: (id: string) =>
      setUnfolded((current) =>
        current.has(id)
          ? new Set([...current].filter((each) => each !== id))
          : new Set([...current, id]),
      ),
  }
}

export type Unfolded = ReturnType<typeof useUnfolded>
