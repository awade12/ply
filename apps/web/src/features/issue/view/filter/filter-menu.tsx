import { Menu } from '@base-ui/react/menu'
import { Button } from '../../../../shared/ui/button.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { MenuPopup, menuRow } from '../../../../shared/window/menu-popup.tsx'
import type { IssueContext } from '../../data/issue-context.ts'
import type { FilterKey, ViewSearch } from '../view-search.ts'
import { useFilters } from './use-filters.tsx'

export type FilterProps = {
  context: IssueContext
  search: ViewSearch
  onChange: (search: ViewSearch) => void
}

type FilterMenuProps = FilterProps & { hidden?: FilterKey }

export function FilterMenu({ context, search, onChange, hidden }: FilterMenuProps) {
  const filters = useFilters(context).filter(
    ({ key, choices }) => key !== hidden && choices.length > 1,
  )
  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <Button look="bare" size="icon" aria-label="Filter" title="Filter">
            <Icon name="filter" />
          </Button>
        }
      />
      <MenuPopup align="end">
        {filters.map(({ key, name, icon, choices }) => (
          <Menu.SubmenuRoot key={key}>
            <Menu.SubmenuTrigger className={menuRow}>
              <Icon name={icon} className="text-ink-muted" />
              {name}
              <Icon name="next" className="ml-auto text-ink-muted" />
            </Menu.SubmenuTrigger>
            <MenuPopup>
              {choices.map(({ value, label, mark }) => {
                const isChosen = search[key] === value
                return (
                  <Menu.Item
                    key={value}
                    onClick={() => onChange({ ...search, [key]: isChosen ? undefined : value })}
                    className={`${menuRow} ${isChosen ? 'text-ink!' : ''}`}
                  >
                    {mark}
                    <span className="max-w-60 truncate">{label}</span>
                    {isChosen && <Icon name="check" className="ml-auto" />}
                  </Menu.Item>
                )
              })}
            </MenuPopup>
          </Menu.SubmenuRoot>
        ))}
      </MenuPopup>
    </Menu.Root>
  )
}
