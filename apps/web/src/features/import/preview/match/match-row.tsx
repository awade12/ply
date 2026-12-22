import type { ReactNode } from 'react'
import { Button } from '../../../../shared/ui/button.tsx'
import { ChoiceMenu } from '../../../../shared/ui/choice-menu.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'

type MatchGroupProps = { title: string; hint?: string; children: ReactNode }

export function MatchGroup({ title, hint, children }: MatchGroupProps) {
  return (
    <section aria-label={title}>
      <h2 className="text-[15px] leading-6 font-semibold">{title}</h2>
      {hint && <p className="font-normal text-ink-muted">{hint}</p>}
      <div className="mt-1.5 flex flex-col">{children}</div>
    </section>
  )
}

type MatchRowProps<Value> = {
  name: string
  count?: number
  selected: Value
  choices: { value: Value; label: string; mark: ReactNode }[]
  onChoose: (value: Value) => void
}

export function MatchRow<Value extends string | null>(props: MatchRowProps<Value>) {
  const { name, count, selected, choices, onChoose } = props
  const chosen = choices.find(({ value }) => value === selected)
  return (
    <div className="flex min-h-9 items-center gap-3">
      <span className="min-w-0 flex-1 truncate text-sm font-normal text-ink-soft">
        {name}
        {count !== undefined && <span className="ml-2 text-ink-muted">{count}</span>}
      </span>
      <ChoiceMenu
        selected={selected}
        choices={choices}
        onChoose={onChoose}
        trigger={
          <Button
            look="bare"
            aria-label={`${name}: ${chosen?.label}`}
            className="w-44 shrink-0 justify-start! px-2! text-sm font-normal"
          >
            {chosen?.mark}
            <span className="truncate">{chosen?.label}</span>
            <Icon name="back" className="ml-auto -rotate-90 text-ink-muted" />
          </Button>
        }
      />
    </div>
  )
}
