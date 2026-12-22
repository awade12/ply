import type { IssueContext } from '../../data/issue-context.ts'
import type { Issue } from '../../data/issue-queries.ts'
import { IssuePicker } from '../../pick/issue-picker.tsx'
import { canHold } from './can-hold.ts'

type ParentDialogProps = {
  issues: Issue[]
  context: IssueContext
  isOpen: boolean
  onClose: () => void
  onChoose: (parentId: string | null) => void
}

export function ParentDialog({ issues, onChoose, ...picker }: ParentDialogProps) {
  const leaveRow = { id: 'leave', title: 'Not part of anything', act: () => onChoose(null) }
  return (
    <IssuePicker
      {...picker}
      title={
        issues.length === 1 ? 'Move under an issue' : `Move ${issues.length} issues under an issue`
      }
      teamId={issues[0]?.teamId ?? ''}
      extraRows={issues.some(({ parentId }) => parentId) ? [leaveRow] : []}
      canChoose={canHold(issues)}
      onChoose={({ id }) => onChoose(id)}
    />
  )
}
