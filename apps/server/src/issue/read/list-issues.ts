import { asc, type Database, desc, eq, issue, sql } from '@tracker/database'
import { selectIssues } from './select-issues.ts'

const maxIssues = 1000
const openFirst = asc(sql`${issue.status} = 'done'`)

export function listIssues(database: Database, teamId: string) {
  return selectIssues(database, eq(issue.teamId, teamId))
    .orderBy(openFirst, desc(issue.number))
    .limit(maxIssues)
}

export function listProjectIssues(database: Database, projectId: string) {
  return selectIssues(database, eq(issue.projectId, projectId))
    .orderBy(openFirst, desc(issue.createdAt))
    .limit(maxIssues)
}
