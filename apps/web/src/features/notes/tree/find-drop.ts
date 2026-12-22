// The middle of a row puts a page inside it. Near its edges the page lands between rows, where the line shows.
import type { PagePlace } from '../data/page-tree.ts'

export type RowBox = {
  id: string
  parentId: string | null
  nextId: string | null
  firstInsideId: string | null
  top: number
  bottom: number
}

export type Drop = PagePlace & { overId: string; edge: 'top' | 'bottom' | null }

const edgeShare = 0.28

export function findDrop(rows: RowBox[], y: number): Drop | undefined {
  const last = rows.at(-1)
  if (!last) return undefined
  if (y > last.bottom) return { parentId: null, beforeId: null, overId: last.id, edge: 'bottom' }
  const row = rows.find(({ bottom }) => y <= bottom) ?? last
  const { id, parentId, nextId, firstInsideId, top, bottom } = row
  const share = (y - top) / (bottom - top)
  if (share < edgeShare) return { parentId, beforeId: id, overId: id, edge: 'top' }
  if (share <= 1 - edgeShare) return { parentId: id, beforeId: null, overId: id, edge: null }
  return firstInsideId
    ? { parentId: id, beforeId: firstInsideId, overId: id, edge: 'bottom' }
    : { parentId, beforeId: nextId, overId: id, edge: 'bottom' }
}
