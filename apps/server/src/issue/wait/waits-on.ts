// An issue waits while any issue it waits on is open. Deleted ones don't count, but count again once restored.
// Someone who can't see the other issue's team only learns that there is one.
import type { IssueStatus } from '@tracker/contract'
import { alias, issue, issueWait, sql } from '@tracker/database'
import { isTeamSeen } from '../../account/limit/team-limit.ts'

type WaitsOn = Pick<typeof issue.$inferSelect, 'id' | 'teamId' | 'number' | 'title'> & {
  status: IssueStatus
  isHidden: boolean
}

export const hiddenIssue = 'An issue in a team you can’t see'

const blocker = alias(issue, 'blocker')

const blockers = sql`from ${issueWait}
  inner join ${issue} as ${blocker} on ${blocker.id} = ${issueWait.waitsOnId}
  where ${issueWait.issueId} = ${issue.id} and ${blocker.deletedAt} is null`

export function readWaitsOn(viewerId: string | null) {
  const isSeen = isTeamSeen(viewerId, sql`${blocker.teamId}`)
  return sql<WaitsOn[]>`(
    select coalesce(json_agg(json_build_object(
      'id', ${blocker.id},
      'teamId', ${blocker.teamId},
      'number', case when ${isSeen} then ${blocker.number} else 0 end,
      'title', case when ${isSeen} then ${blocker.title} else ${hiddenIssue} end,
      'status', ${blocker.status},
      'isHidden', not ${isSeen}
    ) order by ${blocker.number}), '[]'::json)
    ${blockers}
  )`
}

export const isWaiting = sql<boolean>`exists (select 1 ${blockers} and ${blocker.status} <> 'done')`
