import { Menu } from '@base-ui/react/menu'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { MenuPopup, menuRow } from '../../../shared/window/menu-popup.tsx'
import { useMoveDocument } from '../../document/actions/use-move-document.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import type { Page } from '../data/page-tree.ts'
import type { Pages } from '../data/use-pages.ts'

type PageOptionsProps = { page: Page; pages: Pages; workspace: Workspace }

export function PageOptions({ page, pages, workspace }: PageOptionsProps) {
  const navigate = useNavigate()
  const { places, move } = useMoveDocument({ documentId: page.id, projectId: null, workspace })
  const isDecision = page.kind === 'decision'
  return (
    <>
      <Menu.Root modal={false}>
        <Menu.Trigger
          render={
            <Button
              look="bare"
              size="icon"
              aria-label="Page options"
              title="More"
              className="text-ink!"
            >
              <Icon name="more" />
            </Button>
          }
        />
        <MenuPopup align="end">
          <Menu.Item className={menuRow} onClick={() => pages.create(page.id)}>
            <Icon name="plus" />
            New page inside
          </Menu.Item>
          <Menu.Item className={menuRow} onClick={() => pages.create(page.id, true)}>
            <Icon name="plus" />
            New board inside
          </Menu.Item>
          <Menu.Item
            className={menuRow}
            onClick={() => navigate({ to: '.', search: { doc: page.id, view: 'history' } })}
          >
            <Icon name="cycle" />
            History
          </Menu.Item>
          {!page.isBoard && (
            <Menu.Item
              className={menuRow}
              onClick={() => pages.change(page.id, { kind: isDecision ? 'note' : 'decision' })}
            >
              <Icon name={isDecision ? 'document' : 'decision'} />
              {isDecision ? 'Mark as note' : 'Mark as decision'}
            </Menu.Item>
          )}
          {!page.isBoard && places.length > 0 && (
            <Menu.SubmenuRoot>
              <Menu.SubmenuTrigger className={menuRow}>
                <Icon name="project" />
                <span className="flex-1">Move to a project</span>
                <Icon name="next" className="text-ink-muted" />
              </Menu.SubmenuTrigger>
              <MenuPopup>
                {places.map(({ value, label, mark }) => (
                  <Menu.Item key={value} className={menuRow} onClick={() => move.mutate(value)}>
                    {mark}
                    <span className="max-w-60 truncate">{label}</span>
                  </Menu.Item>
                ))}
              </MenuPopup>
            </Menu.SubmenuRoot>
          )}
          <Menu.Item className={menuRow} onClick={() => pages.remove(page)}>
            <Icon name="trash" />
            Delete
          </Menu.Item>
        </MenuPopup>
      </Menu.Root>
      {move.error && (
        <span role="alert" className="text-danger">
          {move.error.message}
        </span>
      )}
    </>
  )
}
