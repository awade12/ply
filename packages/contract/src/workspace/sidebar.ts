// The projects one person moved or hid, and their favorite notes. Ids that are gone do no harm.
import { z } from 'zod'

const places = z.array(z.string().min(1).max(100)).max(1000)

export const sidebarLayout = z.object({
  order: places,
  hidden: places,
  favorites: places.default([]),
})

export type SidebarLayout = z.infer<typeof sidebarLayout>
export type SavedSidebar = z.input<typeof sidebarLayout>
