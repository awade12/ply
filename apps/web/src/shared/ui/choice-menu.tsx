import { Menu } from '@base-ui/react/menu'
import type { ReactElement, ReactNode, RefObject } from 'react'
import { MenuPopup, menuRow } from '../window/menu-popup.tsx'

type Choice<Value> = { value: Value; label: string; mark: ReactNode }

type ChoiceMenuProps<Value> = {
  trigger: ReactElement
  selected: Value
  choices: Choice<Value>[]
  onChoose: (value: Value) => void
  nextField?: RefObject<HTMLElement | null>
}

export function ChoiceMenu<Value extends string | null>(props: ChoiceMenuProps<Value>) {
  const { trigger, selected, choices, onChoose, nextField } = props
  return (
    <Menu.Root>
      <Menu.Trigger render={trigger} />
      <MenuPopup nextField={nextField}>
        {choices.map(({ value, label, mark }) => (
          <Menu.Item
            key={value ?? 'nobody'}
            onClick={() => onChoose(value)}
            className={`${menuRow} ${value === selected ? 'text-ink!' : ''}`}
          >
            {mark}
            <span className="max-w-60 truncate">{label}</span>
          </Menu.Item>
        ))}
      </MenuPopup>
    </Menu.Root>
  )
}
