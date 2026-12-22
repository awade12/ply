// The row lock stops a sub-issue from being added while its parent becomes a sub-issue itself.
import { and, eq, isNull, issue, type Transaction } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'

export async function requireNoSubIssues(transaction: Transaction, issueId: string) {
  await transaction.select({ id: issue.id }).from(issue).where(eq(issue.id, issueId)).for('update')
  const count = await transaction.$count(
    issue,
    and(eq(issue.parentId, issueId), isNull(issue.deletedAt)),
  )
  if (count > 0) {
    throw new HTTPException(422, {
      message: 'An issue with its own sub-issues can’t go under another',
    })
  }
}
