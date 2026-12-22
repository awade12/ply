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
} from '@tracker/database'

const countIssues = (condition = sql`true`) =>
  sql<number>`(count(${issue.id}) filter (where ${condition}))::int`

const teamIds = sql<
  string[]
>`coalesce(json_agg(distinct ${issue.teamId}) filter (where ${issue.id} is not null), '[]')`

export function listProjects(database: Database, organizationId: string) {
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
    .where(and(eq(project.organizationId, organizationId), isNull(project.deletedAt)))
    .groupBy(project.id)
    .orderBy(desc(project.createdAt))
}
