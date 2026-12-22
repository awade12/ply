import type { ProjectColor } from '@tracker/contract'
import { tagColors } from '../../../shared/color/tag-colors.ts'
import type { Workspace } from '../../team/workspace-queries.ts'

export function LabelMark({ color }: { color?: ProjectColor }) {
  return (
    <span className="grid size-4 shrink-0 place-items-center">
      <span
        className={`size-2 rounded-full ${color ? tagColors[color] : 'border border-dashed border-ink-muted'}`}
      />
    </span>
  )
}

export const findLabels = ({ labels }: Workspace, labelIds: string[]) =>
  labels.filter(({ id }) => labelIds.includes(id))

type LabelNamesProps = { workspace: Workspace; labelIds: string[]; limit: number }

export function LabelNames({ workspace, labelIds, limit }: LabelNamesProps) {
  const labels = findLabels(workspace, labelIds)
  const hiddenLabels = labels.slice(limit)
  return (
    <>
      {labels.slice(0, limit).map(({ id, name, color }) => (
        <span key={id} className="flex min-w-0 items-center gap-1 text-xs text-ink-soft">
          <LabelMark color={color} />
          <span className="max-w-28 truncate">{name}</span>
        </span>
      ))}
      {hiddenLabels.length > 0 && (
        <span
          title={hiddenLabels.map(({ name }) => name).join(', ')}
          className="text-xs text-ink-muted"
        >
          +{hiddenLabels.length}
        </span>
      )}
    </>
  )
}
