import { and, type Database, eq, isNull, issue, type Transaction, team } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'

const issuePattern = /^([A-Z][A-Z0-9]*)-(\d{1,9})$/

export async function findIssueIds(
  reader: Database | Transaction,
  organizationId: string,
  names: string[],
) {
  const ids: string[] = []
  for (const name of names) ids.push((await findIssue(reader, organizationId, name)).id)
  return ids
}

export async function findIssue(
  reader: Database | Transaction,
  organizationId: string,
  name: string,
) {
  const [, code = '', number = 0] = name.trim().toUpperCase().match(issuePattern) ?? []
  const [found] = await reader
    .select({
      id: issue.id,
      teamId: issue.teamId,
      number: issue.number,
      projectId: issue.projectId,
    })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(
      and(
        eq(team.organizationId, organizationId),
        eq(team.code, code),
        eq(issue.number, Number(number)),
        isNull(issue.deletedAt),
      ),
    )
  if (!found) throw new HTTPException(404, { message: `There is no issue called ${name.trim()}` })
  return found
}
