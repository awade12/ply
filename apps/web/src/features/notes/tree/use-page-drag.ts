// The library tells about a move before it saves the new position, so the position comes from the move itself.
import type { DragDropEventHandlers } from '@dnd-kit/react'
import { useRef, useState } from 'react'
import { listInside, listUnder, type Page, type PagePlace } from '../data/page-tree.ts'
import type { Unfolded } from '../data/use-unfolded.ts'
import { type Drop, findDrop, type RowBox } from './find-drop.ts'

type PageDrag = {
  pages: Page[]
  unfolded: Unfolded
  onPlace: (id: string, place: PagePlace) => void
}

export function usePageDrag({ pages, unfolded, onPlace }: PageDrag) {
  const list = useRef<HTMLDivElement>(null)
  const latest = useRef<Drop>(undefined)
  const [drop, setDrop] = useState<Drop>()

  function show(next: Drop | undefined) {
    latest.current = next
    setDrop(next)
  }

  function measure(movingId: string): RowBox[] {
    const moving = new Set([movingId, ...listInside(pages, movingId)])
    const rows = list.current?.querySelectorAll<HTMLElement>('[data-page]') ?? []
    return [...rows].flatMap((row) => {
      const page = pages.find(({ id }) => id === row.dataset.page)
      if (!page || moving.has(page.id) || row.closest('[inert]')) return []
      const stayingUnder = (id: string | null) =>
        listUnder(pages, id).filter((each) => !moving.has(each.id))
      const beside = stayingUnder(page.parentId)
      const inside = unfolded.isUnfolded(page.id) ? stayingUnder(page.id) : []
      const { top, bottom } = row.getBoundingClientRect()
      return {
        id: page.id,
        parentId: page.parentId,
        nextId: beside[beside.indexOf(page) + 1]?.id ?? null,
        firstInsideId: inside[0]?.id ?? null,
        top,
        bottom,
      }
    })
  }

  const handlers: Partial<DragDropEventHandlers> = {
    onDragMove({ operation, to, by }) {
      const { source, position } = operation
      const y = to?.y ?? position.current.y + (by?.y ?? 0)
      if (source) show(findDrop(measure(String(source.id)), y))
    },
    onDragEnd({ canceled, operation: { source } }) {
      const chosen = latest.current
      show(undefined)
      if (canceled || !chosen || !source) return
      const { parentId, beforeId } = chosen
      if (parentId) unfolded.unfold(parentId)
      onPlace(String(source.id), { parentId, beforeId })
    },
  }

  return { list, drop, handlers }
}
