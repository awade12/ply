// The iPhone has no toSorted, so this sorts the copy that filter made.
import type { DocumentSummary } from '../api/work.ts'

export type Page = DocumentSummary
export type PagePlace = { parentId: string | null; beforeId: string | null }

export const listUnder = (pages: Page[], parentId: string | null) =>
  pages
    .filter((page) => page.parentId === parentId)
    .sort(
      (one, other) => one.position - other.position || one.createdAt.localeCompare(other.createdAt),
    )

export function listAbove(pages: Page[], page: Page | undefined): Page[] {
  const parent = pages.find(({ id }) => id === page?.parentId)
  return parent ? [...listAbove(pages, parent), parent] : []
}

export const listInside = (pages: Page[], id: string): string[] =>
  pages
    .filter(({ parentId }) => parentId === id)
    .flatMap((page) => [page.id, ...listInside(pages, page.id)])

export function putInPlace(pages: Page[], id: string, { parentId, beforeId }: PagePlace) {
  const beside = listUnder(pages, parentId).flatMap((page) => (page.id === id ? [] : page.id))
  const index = beforeId ? beside.indexOf(beforeId) : beside.length
  const order = beside.toSpliced(index < 0 ? beside.length : index, 0, id)
  return pages.map((page) => {
    const position = order.indexOf(page.id)
    if (position < 0) return page
    return page.id === id ? { ...page, parentId, position } : { ...page, position }
  })
}

export const findOpen = (pages: Page[], doc: string | undefined) =>
  pages.find(({ id }) => id === doc) ?? listUnder(pages, null)[0]
