import { keepDeletedDays } from '@tracker/contract'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { describeMoment } from '../../shared/date/days.ts'
import { Button } from '../../shared/ui/button.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'

const dayMilliseconds = 86_400_000

function describeTimeLeft(deletedAt: string) {
  const passed = Date.now() - new Date(deletedAt).getTime()
  const days = Math.max(1, Math.ceil(keepDeletedDays - passed / dayMilliseconds))
  return days === 1 ? '1 day left' : `${days} days left`
}

type DeletedRowProps = {
  mark: ReactNode
  title: string
  deletedAt: string | null
  deleterId: string | null
  context: IssueContext
  isBusy: boolean
  onRestore: () => void
}

export function DeletedRow(props: DeletedRowProps) {
  const { mark, title, deletedAt, deleterId, context, isBusy, onRestore } = props
  const deleter = context.workspace.people.find(({ id }) => id === deleterId)
  const name = deleterId === context.userId ? 'you' : (deleter?.name ?? 'someone who left')
  return (
    <motion.li
      layout="position"
      exit={{ opacity: 0, x: 12 }}
      className="flex min-h-15.5 items-center gap-3"
    >
      {mark}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{title}</span>
        {deletedAt && (
          <span className="block truncate text-xs leading-5 font-normal text-ink-muted">
            Deleted by {name}, {describeMoment(deletedAt)}
          </span>
        )}
      </span>
      {deletedAt && (
        <span className="text-xs font-normal text-ink-soft">{describeTimeLeft(deletedAt)}</span>
      )}
      <Button aria-label={`Restore ${title}`} disabled={isBusy} onClick={onRestore}>
        Restore
      </Button>
    </motion.li>
  )
}
