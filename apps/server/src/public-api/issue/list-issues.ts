// The cursor is the last issue of the page before. Its exact place is looked up, so new issues never shift a page.
import { issueStatuses } from '@tracker/contract'
import { and, desc, eq, inArray, isNull, issue, sql, team } from '@tracker/database'
import { z } from 'zod'
import { selectIssues } from '../../issue/read/select-issues.ts'
import type { Caller } from '../request/endpoint.ts'
import { cutPage, id, moment, paging, personId } from '../request/shapes.ts'
import { loadNames, showIssue } from './issue-shape.ts'

const statuses = z
  .string()
  .transform((text) => text.split(','))
  .pipe(z.array(z.enum(issueStatuses)))
  .describe(`One or more, separated by commas: ${issueStatuses.join(', ')}`)

export const issueFilters = z.strictObject({
  ...paging,
  cursor: id.optional().describe('The nextCursor of the page before'),
  teamId: id.optional(),
  status: statuses.optional(),
  holderId: personId.optional().describe('A person’s id, "me", or "none" for no one’s move'),
  projectId: id.optional(),
  cycleId: id.optional(),
  parentId: id.optional().describe('Lists the sub-issues of an issue'),
  labelId: id.optional(),
  updatedSince: moment.optional().describe('Only issues changed at or after this moment'),
})

function matchHolder(holderId: string | undefined, ownId: string) {
  if (!holderId) return undefined
  if (holderId === 'none') return isNull(issue.holderId)
  return eq(issue.holderId, holderId === 'me' ? ownId : holderId)
}

export async function listIssues(caller: Caller, filters: z.output<typeof issueFilters>) {
  const { database, actor } = caller
  const { limit, cursor, teamId, status, holderId, projectId, cycleId, parentId } = filters
  const { labelId, updatedSince } = filters
  const [rows, names] = await Promise.all([
    selectIssues(
      database,
      actor.id,
      and(
        eq(team.organizationId, actor.organizationId),
        teamId ? eq(issue.teamId, teamId) : undefined,
        status ? inArray(issue.status, status) : undefined,
        matchHolder(holderId, actor.id),
        projectId ? eq(issue.projectId, projectId) : undefined,
        cycleId ? eq(issue.cycleId, cycleId) : undefined,
        parentId ? eq(issue.parentId, parentId) : undefined,
        labelId
          ? sql`exists (select 1 from issue_label where issue_label.issue_id = ${issue.id} and issue_label.label_id = ${labelId})`
          : undefined,
        updatedSince ? sql`${issue.updatedAt} >= ${updatedSince}` : undefined,
        cursor
          ? sql`(${issue.createdAt}, ${issue.id}) < (select last.created_at, last.id from issue as last where last.id = ${cursor})`
          : undefined,
      ),
    )
      .orderBy(desc(issue.createdAt), desc(issue.id))
      .limit(limit + 1),
    loadNames(caller),
  ])
  const { data, nextCursor } = cutPage(rows, limit, (row) => row.id)
  return { data: data.map((row) => showIssue(row, names)), nextCursor }
}
