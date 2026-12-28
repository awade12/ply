// A member can be limited to some of a workspace's teams. No list means they see every team, also new ones.
// Each check is part of a query that reads from team, project or document under its own name.
// Webhooks belong to the whole workspace and copies are made by Ply itself, so those read with null and see everything.
// A limited person sees the projects their teams work in, and empty ones they started. Workspace notes stay hidden.
import {
  and,
  type Database,
  eq,
  member,
  type SQL,
  sql,
  type Transaction,
  type user,
} from '@tracker/database'

export type Viewer = { id: string; organizationId: string }

type PersonId = string | typeof user.id | null

const isAllowed = (personId: PersonId, organizationId: SQL, condition: SQL) =>
  personId === null
    ? sql<boolean>`true`
    : sql<boolean>`exists (
        select 1 from member as viewer
        where viewer.user_id = ${personId} and viewer.organization_id = ${organizationId}
        and (viewer.team_ids is null or ${condition})
      )`

export const isTeamSeen = (personId: PersonId, teamId = sql`team.id`) =>
  isAllowed(personId, sql`team.organization_id`, sql`${teamId} = any(viewer.team_ids)`)

export const isProjectSeen = (personId: PersonId) =>
  isAllowed(
    personId,
    sql`project.organization_id`,
    sql`exists (
      select 1 from issue as placed
      where placed.project_id = project.id and placed.team_id = any(viewer.team_ids)
    ) or (
      project.creator_id = viewer.user_id
      and not exists (select 1 from issue as placed where placed.project_id = project.id)
    )`,
  )

export const isDocumentSeen = (personId: PersonId) =>
  sql<boolean>`case when document.project_id is null
    then ${isAllowed(personId, sql`document.organization_id`, sql`false`)}
    else ${isProjectSeen(personId)} end`

export async function findTeamLimit(
  reader: Database | Transaction,
  { id, organizationId }: Viewer,
): Promise<string[] | null> {
  const [found] = await reader
    .select({ teamIds: member.teamIds })
    .from(member)
    .where(and(eq(member.organizationId, organizationId), eq(member.userId, id)))
  return found ? found.teamIds : []
}

export const canSeeTeam = (teamIds: string[] | null, teamId: string) =>
  !teamIds || teamIds.includes(teamId)
