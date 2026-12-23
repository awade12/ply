import { z } from 'zod'

const searchPlaces = ['everywhere', 'notes'] as const

export const searchInput = z.object({
  words: z.string().trim().min(1).max(200),
  place: z.enum(searchPlaces).default('everywhere'),
})

export type SearchPlace = (typeof searchPlaces)[number]
