import { Menu } from '@base-ui/react/menu'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { MenuPopup } from '../../../shared/window/menu-popup.tsx'
import type { Pages } from '../data/use-pages.ts'
import { IconArt } from '../look/page-mark.tsx'

const choices = [
  { isBoard: false, icon: 'book', name: 'Page', text: 'Write, plan and keep lists' },
  { isBoard: true, icon: 'shapes', name: 'Board', text: 'Draw and stick notes' },
] as const

export function NewMenu({ pages }: { pages: Pages }) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        disabled={pages.isCreating}
        render={
          <Button
            look="bare"
            size="icon"
            aria-label="New page or board"
            title="New"
            className="mr-1 text-ink! hover:bg-ink/10!"
          >
            <Icon name="plus" />
          </Button>
        }
      />
      <MenuPopup>
        {choices.map(({ isBoard, icon, name, text }) => (
          <Menu.Item
            key={name}
            onClick={() => pages.create(null, isBoard)}
            className="flex w-64 cursor-pointer items-center gap-3 rounded-[7px] px-3 py-2.5 outline-none data-highlighted:bg-chip"
          >
            <IconArt icon={icon} className="size-5.5" />
            <span>
              <span className="block">{name}</span>
              <span className="block font-normal text-ink-soft">{text}</span>
            </span>
          </Menu.Item>
        ))}
      </MenuPopup>
    </Menu.Root>
  )
}
