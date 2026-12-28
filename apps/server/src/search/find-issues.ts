import { and, asc, type Database, desc, eq, issue, sql, team } from '@tracker/database'
import type { Viewer } from '../account/limit/team-limit.ts'
import { selectIssues } from '../issue/read/select-issues.ts'
import { hasEveryWord } from './match-words.ts'

const maxFound = 8

export function findIssues(database: Database, { id, organizationId }: Viewer, words: string[]) {
  const nameAndTitle = sql`concat(${team.code}, '-', ${issue.number}, ' ', ${issue.title})`
  return selectIssues(
    database,
    id,
    and(eq(team.organizationId, organizationId), hasEveryWord(nameAndTitle, words)),
  )
    .orderBy(asc(sql`${issue.status} = 'done'`), desc(issue.updatedAt))
    .limit(maxFound)
}
