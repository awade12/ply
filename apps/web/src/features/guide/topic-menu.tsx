import { Menu } from '@base-ui/react/menu'
import { Link } from '@tanstack/react-router'
import { Icon } from '../../shared/ui/icon.tsx'
import { MenuPopup, menuRow } from '../../shared/window/menu-popup.tsx'
import { type findPage, guideParts } from './content/guide.ts'

type TopicMenuProps = { page: NonNullable<ReturnType<typeof findPage>> }

export function TopicMenu({ page }: TopicMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger className="flex h-11 items-center gap-1.5 text-[15px] font-normal text-ink-muted">
        {page.part}
        <span className="font-semibold text-ink">{page.title}</span>
        <Icon name="next" className="rotate-90" />
      </Menu.Trigger>
      <MenuPopup>
        {guideParts.map(({ title, pages }) => (
          <Menu.Group key={title}>
            <Menu.GroupLabel className="px-2 pt-2 pb-1 font-normal text-ink-muted">
              {title}
            </Menu.GroupLabel>
            {pages.map(({ name, title: pageTitle }) => (
              <Menu.Item
                key={name}
                render={<Link to="/docs/$page" params={{ page: name }} />}
                className={`${menuRow} h-10 text-[15px] ${name === page.name ? 'text-ink' : ''}`}
              >
                {pageTitle}
              </Menu.Item>
            ))}
          </Menu.Group>
        ))}
      </MenuPopup>
    </Menu.Root>
  )
}
