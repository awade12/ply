// Deleted issues never leave here, and a deleted project reads as no project.
// The joins are always there: without one, Drizzle drops table names and the inner queries break.
import {
  alias,
  and,
  type Database,
  eq,
  getTableColumns,
  isNull,
  issue,
  issueLabel,
  issueRepeat,
  project,
  type SQL,
  sql,
  type Transaction,
  team,
} from '@tracker/database'
import { waitsOn } from '../wait/waits-on.ts'

type SubIssueCounts = { issueCount: number; activeCount: number; doneCount: number }

const parent = alias(issue, 'parent')
const child = alias(issue, 'child')

const { deletedAt: _deletedAt, deleterId: _deleterId, ...columns } = getTableColumns(issue)

const labelIds = sql<string[]>`(
  select coalesce(json_agg(${issueLabel.labelId}), '[]'::json)
  from ${issueLabel} where ${issueLabel.issueId} = ${issue.id}
)`

const subIssueCounts = sql<SubIssueCounts>`(
  select json_build_object(
    'issueCount', count(*),
    'activeCount', count(*) filter (where ${child.status} in ('in-progress', 'in-review')),
    'doneCount', count(*) filter (where ${child.status} = 'done')
  )
  from ${issue} as ${child} where ${child.parentId} = ${issue.id} and ${child.deletedAt} is null
)`

export function selectIssues(reader: Database | Transaction, condition?: SQL) {
  return reader
    .select({
      ...columns,
      projectId: project.id,
      parentTitle: parent.title,
      labelIds,
      subIssueCounts,
      waitsOn,
      repeat: {
        every: issueRepeat.every,
        nextOn: issueRepeat.nextOn,
        daysEarly: issueRepeat.daysEarly,
        holderId: issueRepeat.holderId,
        timeZone: issueRepeat.timeZone,
      },
    })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .leftJoin(parent, eq(parent.id, issue.parentId))
    .leftJoin(issueRepeat, eq(issueRepeat.issueId, issue.id))
    .leftJoin(project, and(eq(project.id, issue.projectId), isNull(project.deletedAt)))
    .where(and(isNull(issue.deletedAt), condition))
}
