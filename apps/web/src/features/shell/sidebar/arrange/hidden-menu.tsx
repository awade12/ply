import { Menu } from '@base-ui/react/menu'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { MenuPopup, menuRow } from '../../../../shared/window/menu-popup.tsx'

type HiddenMenuProps = {
  items: { id: string; name: string }[]
  onShow: (id: string) => void
}

export function HiddenMenu({ items, onShow }: HiddenMenuProps) {
  if (items.length === 0) return null
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        data-glide
        className="mt-2 flex h-8 w-full items-center rounded-lg px-2.5 font-normal text-ink-muted transition-colors hover:text-ink data-popup-open:bg-selected"
      >
        {items.length} hidden
      </Menu.Trigger>
      <MenuPopup>
        <Menu.Group>
          <Menu.GroupLabel className="px-2 py-1.5 text-xs font-normal text-ink-muted">
            Show again
          </Menu.GroupLabel>
          {items.map(({ id, name }) => (
            <Menu.Item key={id} className={menuRow} onClick={() => onShow(id)}>
              <Icon name="plus" />
              <span className="max-w-52 truncate">{name}</span>
            </Menu.Item>
          ))}
        </Menu.Group>
      </MenuPopup>
    </Menu.Root>
  )
}
