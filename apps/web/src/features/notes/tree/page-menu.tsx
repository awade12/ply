import { Menu } from '@base-ui/react/menu'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { MenuPopup, menuRow } from '../../../shared/window/menu-popup.tsx'
import type { Layout } from '../../shell/sidebar/arrange/use-layout.ts'
import { listUnder, type Page } from '../data/page-tree.ts'
import type { Pages } from '../data/use-pages.ts'

type PageMenuProps = { page: Page; pages: Pages; layout: Layout; onUnfold: (id: string) => void }

export function PageMenu({ page, pages, layout, onUnfold }: PageMenuProps) {
  const { id, parentId } = page
  const beside = listUnder(pages.pages, parentId)
  const index = beside.findIndex((each) => each.id === id)
  const previous = beside[index - 1]
  const parent = pages.pages.find((each) => each.id === parentId)
  const isFavorite = layout.favorites.includes(id)

  function putInside(holder: Page) {
    onUnfold(holder.id)
    pages.place(id, { parentId: holder.id, beforeId: null })
  }

  function takeOut(holder: Page) {
    const around = listUnder(pages.pages, holder.parentId)
    const next = around[around.findIndex((each) => each.id === holder.id) + 1]
    pages.place(id, { parentId: holder.parentId, beforeId: next?.id ?? null })
  }

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            look="bare"
            size="icon"
            aria-label={`Arrange ${page.title || 'Untitled'}`}
            title="More"
            className="hover:bg-ink/10! size-6!"
          >
            <Icon name="more" />
          </Button>
        }
      />
      <MenuPopup>
        <Menu.Item className={menuRow} onClick={() => pages.create(id)}>
          <Icon name="plus" />
          New page inside
        </Menu.Item>
        <Menu.Item className={menuRow} onClick={() => pages.create(id, true)}>
          <Icon name="plus" />
          New board inside
        </Menu.Item>
        <Menu.Item className={menuRow} onClick={() => layout.toggleFavorite(id)}>
          <Icon name="star" />
          {isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        </Menu.Item>
        {previous && (
          <Menu.Item
            className={menuRow}
            onClick={() => pages.place(id, { parentId, beforeId: previous.id })}
          >
            <Icon name="send" />
            Move up
          </Menu.Item>
        )}
        {index < beside.length - 1 && (
          <Menu.Item
            className={menuRow}
            onClick={() => pages.place(id, { parentId, beforeId: beside[index + 2]?.id ?? null })}
          >
            <Icon name="send" className="rotate-180" />
            Move down
          </Menu.Item>
        )}
        {previous && (
          <Menu.Item className={menuRow} onClick={() => putInside(previous)}>
            <Icon name="under" />
            <span className="max-w-52 truncate">Put inside {previous.title || 'Untitled'}</span>
          </Menu.Item>
        )}
        {parent && (
          <Menu.Item className={menuRow} onClick={() => takeOut(parent)}>
            <Icon name="back" />
            <span className="max-w-52 truncate">Take out of {parent.title || 'Untitled'}</span>
          </Menu.Item>
        )}
        <Menu.Item className={menuRow} onClick={() => pages.remove(page)}>
          <Icon name="trash" />
          Delete
        </Menu.Item>
      </MenuPopup>
    </Menu.Root>
  )
}
