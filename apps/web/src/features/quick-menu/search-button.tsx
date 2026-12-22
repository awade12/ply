import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import { useOpenMenu } from './menu-context.ts'

export function SearchButton() {
  return (
    <Button
      look="bare"
      aria-label="Search"
      title="Search and quick menu (⌘K)"
      onClick={useOpenMenu()}
      className="h-7 px-1.5"
    >
      <Icon name="search" />
      <span className="font-normal text-ink-muted @max-2xl:hidden">⌘K</span>
    </Button>
  )
}
