import type { ReactNode } from 'react'
import { ChoiceMenu } from '../../../shared/ui/choice-menu.tsx'
import { ChipButton } from './chip-button.tsx'

type ChipMenuProps<Value extends string | null> = {
  name: string
  value: Value
  choices: { value: Value; label: string; mark: ReactNode }[]
  onChange: (value: Value) => void
}

export function ChipMenu<Value extends string | null>(props: ChipMenuProps<Value>) {
  const { name, value, choices, onChange } = props
  const current = choices.find((choice) => choice.value === value)
  return (
    <ChoiceMenu
      selected={value}
      choices={choices}
      onChoose={onChange}
      trigger={
        <ChipButton aria-label={`${name}: ${current?.label}`}>
          {current?.mark}
          <span className="truncate">{current?.label}</span>
        </ChipButton>
      }
    />
  )
}
