import { and, asc, type Database, desc, eq, issue, sql, team } from '@tracker/database'
import { selectIssues } from '../issue/read/select-issues.ts'
import { hasEveryWord } from './match-words.ts'

const maxFound = 8

export function findIssues(database: Database, organizationId: string, words: string[]) {
  const nameAndTitle = sql`concat(${team.code}, '-', ${issue.number}, ' ', ${issue.title})`
  return selectIssues(
    database,
    and(eq(team.organizationId, organizationId), hasEveryWord(nameAndTitle, words)),
  )
    .orderBy(asc(sql`${issue.status} = 'done'`), desc(issue.updatedAt))
    .limit(maxFound)
}
