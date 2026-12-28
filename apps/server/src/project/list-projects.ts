// Someone limited to some teams gets counts of only the issues they can see.
import {
  and,
  type Database,
  desc,
  eq,
  getTableColumns,
  isNull,
  issue,
  project,
  sql,
  team,
} from '@tracker/database'
import { isProjectSeen, isTeamSeen, type Viewer } from '../account/limit/team-limit.ts'

const countIssues = (condition = sql`true`) =>
  sql<number>`(count(${issue.id}) filter (where ${team.id} is not null and ${condition}))::int`

const teamIds = sql<
  string[]
>`coalesce(json_agg(distinct ${team.id}) filter (where ${team.id} is not null), '[]')`

export function listProjects(
  database: Database,
  { id, organizationId }: Viewer | (Omit<Viewer, 'id'> & { id: null }),
) {
  return database
    .select({
      ...getTableColumns(project),
      teamIds,
      issueCount: countIssues(),
      activeCount: countIssues(sql`${issue.status} in ('in-progress', 'in-review')`),
      doneCount: countIssues(sql`${issue.status} = 'done'`),
    })
    .from(project)
    .leftJoin(issue, and(eq(issue.projectId, project.id), isNull(issue.deletedAt)))
    .leftJoin(team, and(eq(team.id, issue.teamId), isTeamSeen(id)))
    .where(
      and(eq(project.organizationId, organizationId), isNull(project.deletedAt), isProjectSeen(id)),
    )
    .groupBy(project.id)
    .orderBy(desc(project.createdAt))
}
