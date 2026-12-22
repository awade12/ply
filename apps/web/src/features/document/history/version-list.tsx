import { describeExactMoment } from '../../../shared/date/days.ts'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import type { Person } from '../../team/workspace-queries.ts'
import type { DocumentVersion } from '../documents-query.ts'

type VersionListProps = {
  versions: DocumentVersion[]
  selectedId?: string
  people: Person[]
  onSelect: (versionId: string) => void
}

export function VersionList({ versions, selectedId, people, onSelect }: VersionListProps) {
  return (
    <ol className="flex flex-col gap-1">
      {versions.map(({ id, editorId, savedAt }, index) => {
        const editor = people.find((person) => person.id === editorId)
        const isSelected = id === selectedId
        return (
          <li key={id}>
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(id)}
              className={`flex w-full gap-2.5 rounded-[8px] p-2.5 text-left hover:bg-selected ${isSelected ? 'bg-chip' : 'text-ink-soft'}`}
            >
              <Avatar person={editor} />
              <span className="min-w-0">
                <span className="block">{index === 0 ? 'Now' : describeExactMoment(savedAt)}</span>
                <span className="block truncate text-xs leading-5 font-normal text-ink-muted">
                  {editor?.name ?? 'Someone who left'}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
