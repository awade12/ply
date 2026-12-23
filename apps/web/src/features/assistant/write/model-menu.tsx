import { Menu } from '@base-ui/react/menu'
import { type ChatModel, chatModels } from '@tracker/contract'
import type { RefObject } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { MenuPopup, menuRow } from '../../../shared/window/menu-popup.tsx'

type ModelMenuProps = {
  selected: ChatModel
  onChoose: (model: ChatModel) => void
  nextField: RefObject<HTMLElement | null>
}

const choices: { model: ChatModel; hint: string }[] = [
  { model: 'claude-fable-5-2', hint: 'For the hardest work. Costs the most' },
  { model: 'claude-opus-5-6', hint: 'For bigger jobs that need care' },
  { model: 'claude-sonnet-5-6', hint: 'Good for most things. Half the price of Opus' },
  { model: 'claude-haiku-5-5', hint: 'For quick questions. Costs the least' },
]

export function ModelMenu({ selected, onChoose, nextField }: ModelMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <Button
            look="bare"
            aria-label={`Model: ${chatModels[selected]}`}
            title="Choose a model"
            className="h-7 shrink-0 px-2 font-normal"
          >
            {chatModels[selected]}
          </Button>
        }
      />
      <MenuPopup align="end" nextField={nextField}>
        <Menu.RadioGroup value={selected} onValueChange={onChoose}>
          {choices.map(({ model, hint }) => (
            <Menu.RadioItem
              key={model}
              value={model}
              closeOnClick
              className={`${menuRow} h-auto! gap-6! py-1.5`}
            >
              <span className="flex-1">
                <span className="block text-ink">{chatModels[model]}</span>
                <span className="block font-normal text-ink-muted">{hint}</span>
              </span>
              <Menu.RadioItemIndicator>
                <Icon name="check" />
              </Menu.RadioItemIndicator>
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </MenuPopup>
    </Menu.Root>
  )
}
