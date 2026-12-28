// All reads share one snapshot, so the history always matches the issue.
// The history names the issue that held this one up, so its title goes when its team is hidden from the reader.
import {
  and,
  asc,
  type Database,
  eq,
  event,
  inArray,
  issue,
  issueWait,
  ne,
} from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { canSeeTeam, findTeamLimit, type Viewer } from '../../account/limit/team-limit.ts'
import { listFiles } from '../../file/issue-files.ts'
import { isShown } from '../comment/deleted-comments.ts'
import { listReactions } from '../comment/reactions.ts'
import { selectIssues } from './select-issues.ts'

export function loadIssue(database: Database, viewer: Viewer, teamId: string, number: number) {
  return database.transaction(
    async (transaction) => {
      const [found] = await selectIssues(
        transaction,
        viewer.id,
        and(eq(issue.teamId, teamId), eq(issue.number, number)),
      )
      if (!found) throw new HTTPException(404, { message: 'Not found' })

      const [parent = null] = found.parentId
        ? await selectIssues(transaction, viewer.id, eq(issue.id, found.parentId))
        : []
      const subIssues = await selectIssues(
        transaction,
        viewer.id,
        eq(issue.parentId, found.id),
      ).orderBy(asc(issue.number))
      const heldUp = transaction
        .select({ id: issueWait.issueId })
        .from(issueWait)
        .where(eq(issueWait.waitsOnId, found.id))
      const waiters = await selectIssues(
        transaction,
        viewer.id,
        and(inArray(issue.id, heldUp), ne(issue.status, 'done')),
      ).orderBy(asc(issue.number))
      const history = await transaction
        .select({
          id: event.id,
          kind: event.kind,
          actorId: event.actorId,
          through: event.through,
          detail: event.detail,
          createdAt: event.createdAt,
        })
        .from(event)
        .where(and(eq(event.issueId, found.id), isShown))
        .orderBy(asc(event.id))
      const commentIds = history.filter(({ kind }) => kind === 'commented').map(({ id }) => id)
      const reactions = await listReactions(transaction, commentIds)
      const teamIds = await findTeamLimit(transaction, viewer)
      const events = history.map(
        ({ detail: { title, teamId: titleTeamId, ...detail }, ...each }) => ({
          ...each,
          detail: canSeeTeam(teamIds, String(titleTeamId)) ? { ...detail, title } : detail,
          reactions: reactions.get(each.id) ?? [],
        }),
      )
      const files = await listFiles(transaction, found.id)
      return { issue: found, parent, subIssues, waiters, events, files }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
}
