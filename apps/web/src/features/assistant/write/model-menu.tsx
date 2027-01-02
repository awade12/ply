import { Menu } from '@base-ui/react/menu'
import { modelChoices } from '@tracker/client'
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
          {modelChoices.map(({ model, hint }) => (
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
