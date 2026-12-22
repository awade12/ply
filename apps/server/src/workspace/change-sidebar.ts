// The sidebar belongs to one person, so nobody else sees it change and it makes no history.
import type { SidebarLayout } from '@tracker/contract'
import { and, type Database, eq, member } from '@tracker/database'
import { requireMember } from '../account/access.ts'

export async function changeSidebar(
  database: Database,
  userId: string,
  organizationId: string,
  sidebar: SidebarLayout,
) {
  await requireMember(database, organizationId, userId)
  await database
    .update(member)
    .set({ sidebar })
    .where(and(eq(member.organizationId, organizationId), eq(member.userId, userId)))
}
