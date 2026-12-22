// A suggestion changes nothing on the issue, so it's announced to open browsers but never joins the history.
import type { SortChoice } from '@tracker/contract'
import { and, type Database, eq, issue, issueSuggestion } from '@tracker/database'
import { requireIssue } from '../account/access.ts'
import { announceChange, appName } from '../live/record-event.ts'
import { isUnsorted } from './list-unsorted.ts'

type Suggestion = { issueId: string; choice: SortChoice; reason: string }

export function suggestChoice(
  database: Database,
  actorId: string,
  { issueId, choice, reason }: Suggestion,
) {
  return database.transaction(async (transaction) => {
    const { team } = await requireIssue(transaction, issueId, actorId)
    const [unsorted] = await transaction
      .select({ id: issue.id })
      .from(issue)
      .where(and(eq(issue.id, issueId), isUnsorted))
    if (!unsorted) return false

    const values = {
      choice,
      reason,
      actorId,
      through: appName.getStore() ?? null,
      createdAt: new Date(),
    }
    await transaction
      .insert(issueSuggestion)
      .values({ issueId, ...values })
      .onConflictDoUpdate({ target: issueSuggestion.issueId, set: values })
    await announceChange(transaction, {
      organizationId: team.organizationId,
      teamId: team.id,
      issueId,
      kind: 'issue-suggested',
    })
    return true
  })
}
