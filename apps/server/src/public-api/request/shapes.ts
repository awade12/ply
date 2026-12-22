// Lists always answer with data and nextCursor, so a short list can start using pages without breaking scripts.
import { z } from 'zod'

const maxPerPage = 100

export const id = z.uuid()
export const personId = z.string().min(1)
export const moment = z.iso.datetime()
export const day = z.iso.date()

export const paging = {
  limit: z.coerce.number().int().min(1).max(maxPerPage).default(50),
  cursor: z.string().min(1).optional().describe('The nextCursor of the page before'),
}

export const listOf = <Item extends z.ZodType>(item: Item) =>
  z.object({ data: z.array(item), nextCursor: z.string().nullable() })

export const everything = <Item>(data: Item[]) => ({ data, nextCursor: null })

export function cutPage<Item>(rows: Item[], limit: number, readId: (row: Item) => string) {
  const data = rows.slice(0, limit)
  const last = data.at(-1)
  return { data, nextCursor: rows.length > limit && last ? readId(last) : null }
}

export function formatMoment(value: Date): string
export function formatMoment(value: Date | null): string | null
export function formatMoment(value: Date | null) {
  return value ? value.toISOString() : null
}
