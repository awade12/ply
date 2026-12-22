import { Icon } from '../../ui/icon.tsx'
import { MenuList, type MenuProps } from './menu-list.tsx'
import type { SlashChoice } from './slash-choices.ts'

export function SlashList(props: MenuProps<SlashChoice>) {
  return (
    <MenuList
      {...props}
      label="Add to the text"
      readKey={({ action }) => action}
      startsGroup={({ action }) => action === 'new-issue'}
      renderItem={({ icon, label, hint }) => (
        <>
          <Icon name={icon} />
          <span className="flex-1">{label}</span>
          <span className="text-xs font-normal text-ink-muted">{hint}</span>
        </>
      )}
    />
  )
}
