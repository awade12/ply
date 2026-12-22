import { Menu } from '@base-ui/react/menu'
import { Button } from '../../../../shared/ui/button.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { MenuPopup, menuRow } from '../../../../shared/window/menu-popup.tsx'
import type { Layout } from './use-layout.ts'

type PlaceMenuProps = { id: string; name: string; ids: string[]; layout: Layout }

export function PlaceMenu({ id, name, ids, layout }: PlaceMenuProps) {
  const index = ids.indexOf(id)

  function moveBy(step: number) {
    const others = ids.filter((each) => each !== id)
    layout.place(others.toSpliced(index + step, 0, id))
  }

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            look="bare"
            size="icon"
            aria-label={`Arrange ${name}`}
            title="Move or hide"
            className="absolute top-0.5 right-0.5 opacity-0 focus-visible:opacity-100 group-hover/place:opacity-100 data-popup-open:opacity-100 pointer-coarse:opacity-100"
          >
            <Icon name="more" />
          </Button>
        }
      />
      <MenuPopup align="end">
        {index > 0 && (
          <Menu.Item className={menuRow} onClick={() => moveBy(-1)}>
            <Icon name="send" />
            Move up
          </Menu.Item>
        )}
        {index < ids.length - 1 && (
          <Menu.Item className={menuRow} onClick={() => moveBy(1)}>
            <Icon name="send" className="rotate-180" />
            Move down
          </Menu.Item>
        )}
        <Menu.Item className={menuRow} onClick={() => layout.toggleHidden(id)}>
          <Icon name="close" />
          Hide from sidebar
        </Menu.Item>
      </MenuPopup>
    </Menu.Root>
  )
}
