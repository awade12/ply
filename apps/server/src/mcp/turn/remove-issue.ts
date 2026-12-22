import { and, type Database, eq, isNotNull, isNull, issue, ne } from '@tracker/database'
import { deleteIssue } from '../../deleted/delete-issue.ts'
import type { Actor } from '../actor.ts'
import { refuse } from '../place/find-by-name.ts'
import { takeTurn } from './take-turn.ts'

export function removeIssue(database: Database, actor: Actor, name: string) {
  return takeTurn(database, actor, name, async (transaction, { id }) => {
    const heldByOthers = and(
      eq(issue.parentId, id),
      isNull(issue.deletedAt),
      isNotNull(issue.holderId),
      ne(issue.holderId, actor.id),
    )
    if (actor.agent && (await transaction.$count(issue, heldByOthers))) {
      throw refuse('It has a sub-issue that is someone else’s move, so you cannot delete it')
    }
    await deleteIssue(transaction, actor.id, id)
  })
}
