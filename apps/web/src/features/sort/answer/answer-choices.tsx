import type { SortChoice } from '@tracker/contract'
import { Icon, type IconName } from '../../../shared/ui/icon.tsx'

type Answer = SortChoice['answer']
type Choice = { answer: Answer; icon: IconName; label: string; short: string; note: string }

const nameReady = (hasCycle: boolean, isBacklog: boolean) => {
  if (hasCycle) return { label: 'Put in this cycle', short: 'Cycle' }
  return isBacklog
    ? { label: 'Ready to start', short: 'Ready' }
    : { label: 'Leave it open', short: 'Open' }
}

export function listChoices(hasCycle: boolean, isBacklog: boolean): Choice[] {
  return [
    {
      answer: 'give',
      icon: 'arrow',
      label: 'Give to someone',
      short: 'Give',
      note: 'It becomes their move',
    },
    {
      answer: 'ready',
      icon: 'cycle',
      ...nameReady(hasCycle, isBacklog),
      note: 'Anyone can pick it up',
    },
    {
      answer: 'backlog',
      icon: 'archive',
      label: isBacklog ? 'Keep in backlog' : 'Move to backlog',
      short: 'Backlog',
      note: 'Not now, but worth keeping',
    },
    {
      answer: 'close',
      icon: 'close',
      label: 'Close it',
      short: 'Close',
      note: "It doesn't matter anymore",
    },
  ]
}

type AnswerChoicesProps = { choices: Choice[]; onChoose: (answer: Answer) => void }

export function AnswerChoices({ choices, onChoose }: AnswerChoicesProps) {
  return (
    <div className="grid grid-cols-4 gap-2 @3xl:-mx-3 @3xl:grid-cols-1 @3xl:gap-0.5">
      {choices.map(({ answer, icon, label, short, note }, index) => (
        <button
          key={answer}
          type="button"
          aria-label={label}
          onClick={() => onChoose(answer)}
          className="flex h-17 flex-col items-center justify-center gap-2 rounded-xl bg-selected transition-colors hover:bg-chip @3xl:h-11 @3xl:flex-row @3xl:justify-start @3xl:gap-3 @3xl:rounded-[10px] @3xl:bg-transparent @3xl:px-3 @3xl:hover:bg-selected"
        >
          <Icon name={icon} className="text-ink-soft" />
          <span className="@3xl:hidden">{short}</span>
          <span className="hidden w-38 shrink-0 text-left text-sm @3xl:block">{label}</span>
          <span className="hidden flex-1 text-left font-normal text-ink-muted @3xl:block">
            {note}
          </span>
          <kbd className="hidden font-sans font-normal text-ink-muted @3xl:block">{index + 1}</kbd>
        </button>
      ))}
    </div>
  )
}
