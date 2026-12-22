import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { FilterMenu, type FilterProps } from './filter/filter-menu.tsx'
import type { FilterKey } from './view-search.ts'

export function ViewButtons(props: FilterProps & { hidden?: FilterKey }) {
  const { search, onChange } = props
  const isBoard = search.layout === 'board'
  const action = isBoard ? 'Show as a list' : 'Show as a board'
  return (
    <>
      <FilterMenu {...props} />
      <Button
        look="bare"
        size="icon"
        aria-label={action}
        title={action}
        onClick={() => onChange({ ...search, layout: isBoard ? undefined : 'board' })}
      >
        <Icon name={isBoard ? 'list' : 'board'} />
      </Button>
    </>
  )
}
