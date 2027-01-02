import type { AnswerChoice, SortAnswer } from '@tracker/client'
import { Icon } from '../../../shared/ui/icon.tsx'

type AnswerChoicesProps = { choices: AnswerChoice[]; onChoose: (answer: SortAnswer) => void }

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
