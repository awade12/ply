import { z } from 'zod'

export const searchInput = z.object({ words: z.string().trim().min(1).max(200) })
