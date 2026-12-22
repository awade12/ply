// A view belongs to one person, so nobody else sees it and it makes no history.
import type { CreateViewInput, UpdateViewInput } from '@tracker/contract'
import { type Database, eq, savedView } from '@tracker/database'
import { requireTeam, requireView } from '../account/access.ts'

export async function createView(
  database: Database,
  userId: string,
  teamId: string,
  input: CreateViewInput,
) {
  await requireTeam(database, teamId, userId)
  const [created] = await database
    .insert(savedView)
    .values({ ...input, teamId, userId })
    .returning({ id: savedView.id })
  if (!created) throw new Error('The view was not saved')
  return created
}

export async function updateView(
  database: Database,
  userId: string,
  viewId: string,
  input: UpdateViewInput,
) {
  await requireView(database, viewId, userId)
  if (Object.keys(input).length === 0) return
  await database.update(savedView).set(input).where(eq(savedView.id, viewId))
}

export async function deleteView(database: Database, userId: string, viewId: string) {
  await requireView(database, viewId, userId)
  await database.delete(savedView).where(eq(savedView.id, viewId))
}
