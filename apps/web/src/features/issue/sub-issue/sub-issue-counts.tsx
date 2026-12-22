import { motion } from 'motion/react'
import type { Issue } from '../data/issue-queries.ts'

const maxBlocks = 10

type SubIssueCountsProps = { counts: Issue['subIssueCounts']; size?: 'small' | 'large' }

export const countSubIssues = (issues: Issue[]) => ({
  issueCount: issues.length,
  activeCount: issues.filter(({ status }) => status === 'in-progress' || status === 'in-review')
    .length,
  doneCount: issues.filter(({ status }) => status === 'done').length,
})

export const describeCounts = ({ doneCount, issueCount }: Issue['subIssueCounts']) =>
  `${doneCount} of ${issueCount} done`

export function SubIssueCounts({ counts, size = 'small' }: SubIssueCountsProps) {
  const { issueCount, activeCount, doneCount } = counts
  const blocks = Array.from({ length: issueCount }, (_, index) => ({
    key: `block-${index}`,
    color:
      index < doneCount ? 'bg-accent' : index < doneCount + activeCount ? 'bg-progress' : 'bg-chip',
  }))
  return (
    <span className="flex items-center gap-2.5 text-xs font-normal text-ink-muted">
      {issueCount <= maxBlocks && (
        <span aria-hidden="true" className="flex gap-[3px]">
          {blocks.map(({ key, color }) => (
            <motion.span
              key={key}
              layout
              className={`h-1 rounded-[2px] transition-colors ${size === 'large' ? 'w-4.5' : 'w-3.5'} ${color}`}
            />
          ))}
        </span>
      )}
      {describeCounts(counts)}
    </span>
  )
}
