// Sub-issues that were deleted together with their parent are left out, because they come back with it.
import {
  alias,
  and,
  type Database,
  desc,
  eq,
  gt,
  issue,
  project,
  sql,
  team,
} from '@tracker/database'
import { isProjectSeen, isTeamSeen, type Viewer } from '../account/limit/team-limit.ts'
import { findPurgeTime } from './purge-deleted.ts'

const parent = alias(issue, 'parent')

export async function listDeleted(database: Database, { id, organizationId }: Viewer) {
  const limit = findPurgeTime()
  const [issues, projects] = await Promise.all([
    database
      .select({
        id: issue.id,
        title: issue.title,
        number: issue.number,
        teamCode: team.code,
        status: issue.status,
        deletedAt: issue.deletedAt,
        deleterId: issue.deleterId,
      })
      .from(issue)
      .innerJoin(team, eq(team.id, issue.teamId))
      .leftJoin(parent, eq(parent.id, issue.parentId))
      .where(
        and(
          eq(team.organizationId, organizationId),
          isTeamSeen(id),
          gt(issue.deletedAt, limit),
          sql`${parent.deletedAt} is distinct from ${issue.deletedAt}`,
        ),
      )
      .orderBy(desc(issue.deletedAt)),
    database
      .select({
        id: project.id,
        name: project.name,
        color: project.color,
        deletedAt: project.deletedAt,
        deleterId: project.deleterId,
      })
      .from(project)
      .where(
        and(
          eq(project.organizationId, organizationId),
          gt(project.deletedAt, limit),
          isProjectSeen(id),
        ),
      )
      .orderBy(desc(project.deletedAt)),
  ])
  return { issues, projects }
}
