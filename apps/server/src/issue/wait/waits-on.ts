// An issue waits while any issue it waits on is open. Deleted ones don't count, but count again once restored.
import type { IssueStatus } from '@tracker/contract'
import { alias, issue, issueWait, sql } from '@tracker/database'

type WaitsOn = Pick<typeof issue.$inferSelect, 'id' | 'teamId' | 'number' | 'title'> & {
  status: IssueStatus
}

const blocker = alias(issue, 'blocker')

const blockers = sql`from ${issueWait}
  inner join ${issue} as ${blocker} on ${blocker.id} = ${issueWait.waitsOnId}
  where ${issueWait.issueId} = ${issue.id} and ${blocker.deletedAt} is null`

export const waitsOn = sql<WaitsOn[]>`(
  select coalesce(json_agg(json_build_object(
    'id', ${blocker.id},
    'teamId', ${blocker.teamId},
    'number', ${blocker.number},
    'title', ${blocker.title},
    'status', ${blocker.status}
  ) order by ${blocker.number}), '[]'::json)
  ${blockers}
)`

export const isWaiting = sql<boolean>`exists (select 1 ${blockers} and ${blocker.status} <> 'done')`
