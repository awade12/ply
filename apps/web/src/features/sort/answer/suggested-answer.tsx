import { Button } from '../../../shared/ui/button.tsx'
import type { Person } from '../../team/workspace-queries.ts'
import type { UnsortedIssue } from '../data/sort-queries.ts'

type SuggestedAnswerProps = {
  title: string
  suggestion: NonNullable<UnsortedIssue['suggestion']>
  people: Person[]
  onAgree: () => void
}

export function SuggestedAnswer({ title, suggestion, people, onAgree }: SuggestedAnswerProps) {
  const { through, actorId, reason } = suggestion
  const source = through ?? people.find(({ id }) => id === actorId)?.name ?? 'Someone'
  return (
    <div className="mb-3 flex gap-x-5 gap-y-4 @max-3xl:flex-col @3xl:mb-6 @3xl:items-center">
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] leading-6">{title}</h2>
        <p className="mt-0.5 font-normal leading-5 wrap-anywhere text-ink-muted">
          {source} suggests this: {reason}
        </p>
      </div>
      <Button look="main" title="Agree (Enter)" className="h-9 @max-3xl:h-12" onClick={onAgree}>
        Agree
        <kbd className="hidden font-sans font-normal @3xl:block">↵</kbd>
      </Button>
    </div>
  )
}
