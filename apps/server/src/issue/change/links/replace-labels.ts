import { eq, issueLabel, type Transaction } from '@tracker/database'

export async function replaceLabels(transaction: Transaction, issueId: string, labelIds: string[]) {
  const before = await transaction
    .delete(issueLabel)
    .where(eq(issueLabel.issueId, issueId))
    .returning({ labelId: issueLabel.labelId })
  const wanted = new Set(labelIds)
  if (wanted.size > 0) {
    await transaction
      .insert(issueLabel)
      .values([...wanted].map((labelId) => ({ issueId, labelId })))
      .onConflictDoNothing()
  }
  return before.length !== wanted.size || before.some(({ labelId }) => !wanted.has(labelId))
}
