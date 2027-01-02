// Many issues share a block, so a big cycle still fits on one line.
const maxBlocks = 40

export type Progress = { doneCount: number; activeCount: number; issueCount: number }

export function splitProgress({ doneCount, activeCount, issueCount }: Progress) {
  const scale = Math.max(1, issueCount / maxBlocks)
  const parts = [
    { name: 'done', count: doneCount, color: 'bg-accent' },
    { name: 'being worked on', count: activeCount, color: 'bg-progress' },
    { name: 'to go', count: issueCount - doneCount - activeCount, color: 'bg-chip' },
  ]
  const blocks = parts.flatMap(({ name, count, color }) =>
    Array.from({ length: Math.ceil(count / scale) }, (_, index) => ({
      key: `${name}-${index}`,
      color,
    })),
  )
  return { parts, blocks }
}
