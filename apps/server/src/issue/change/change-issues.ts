// Everything happens in one transaction, in a fixed order, so it's all saved or nothing is.
import type { ChangeIssuesInput } from '@tracker/contract'
import { type Database, eq, issueLabel, type Transaction } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireIssue } from '../../account/access.ts'
import { passIssue } from './pass-issue.ts'
import { updateIssue } from './update-issue.ts'

const maxLabels = 20

async function mixLabels(
  transaction: Transaction,
  issueId: string,
  added: string[] = [],
  removed: string[] = [],
) {
  const saved = await transaction
    .select({ labelId: issueLabel.labelId })
    .from(issueLabel)
    .where(eq(issueLabel.issueId, issueId))
  const kept = saved.map(({ labelId }) => labelId).filter((id) => !removed.includes(id))
  const labelIds = [...new Set([...kept, ...added])]
  if (labelIds.length > maxLabels) {
    throw new HTTPException(422, { message: `An issue can have up to ${maxLabels} labels` })
  }
  return labelIds
}

export function changeIssues(
  database: Database,
  actorId: string,
  { issueIds, change }: ChangeIssuesInput,
) {
  return database.transaction(async (transaction) => {
    for (const issueId of [...new Set(issueIds)].sort()) {
      if ('holderId' in change) {
        const { issue: before } = await requireIssue(transaction, issueId, actorId)
        const isSame = before.holderId === change.holderId && !change.nextStep
        if (!isSame) await passIssue(transaction, actorId, issueId, change)
        continue
      }
      const { addLabelIds, removeLabelIds, ...fields } = change
      const labelIds =
        addLabelIds || removeLabelIds
          ? await mixLabels(transaction, issueId, addLabelIds, removeLabelIds)
          : undefined
      await updateIssue(transaction, actorId, issueId, { ...fields, labelIds })
    }
  })
}
