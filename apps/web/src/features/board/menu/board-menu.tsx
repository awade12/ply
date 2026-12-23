// One menu for the whole board. It's about the picked things, or about the board when nothing is picked.
import { Menu } from '@base-ui/react/menu'
import type { ActionName } from '@excalidraw/excalidraw/actions/types'
import type { ReactNode } from 'react'
import { Icon } from '../../../shared/ui/icon.tsx'
import { MenuPopup, type MenuPopupProps, menuRow } from '../../../shared/window/menu-popup.tsx'
import type { Look } from '../canvas/read-look.ts'

export type MenuPlace = MenuPopupProps['anchor']

type BoardMenuProps = {
  place: MenuPlace
  nextField: MenuPopupProps['nextField']
  look: Look
  isWatching: boolean
  onClose: () => void
  onAction: (name: ActionName) => void
  onShowEverything: () => void
  onSavePicture: () => void
}

type Command = { name: string; action: ActionName; key?: string }

const isMac = /mac|iphone|ipad/i.test(navigator.platform)
const withCommand = (key: string) => (isMac ? `⌘${key}` : `Ctrl ${key}`)

const sides: Command[] = [
  { name: 'Left edges', action: 'alignLeft' },
  { name: 'Centers, side to side', action: 'alignHorizontallyCentered' },
  { name: 'Right edges', action: 'alignRight' },
  { name: 'Top edges', action: 'alignTop' },
  { name: 'Centers, up and down', action: 'alignVerticallyCentered' },
  { name: 'Bottom edges', action: 'alignBottom' },
]
const spreads: Command[] = [
  { name: 'Spread out in a row', action: 'distributeHorizontally' },
  { name: 'Spread out in a column', action: 'distributeVertically' },
]
const layers: Command[] = [
  { name: 'All the way to the front', action: 'bringToFront' },
  { name: 'Forward', action: 'bringForward', key: withCommand(']') },
  { name: 'Backward', action: 'sendBackward', key: withCommand('[') },
  { name: 'All the way to the back', action: 'sendToBack' },
]
const flips: Command[] = [
  { name: 'Sideways', action: 'flipHorizontal' },
  { name: 'Upside down', action: 'flipVertical' },
]

function Row({ name, hint, onClick }: { name: string; hint?: string; onClick: () => void }) {
  return (
    <Menu.Item onClick={onClick} className={menuRow}>
      <span className="flex-1">{name}</span>
      {hint && <span className="pl-6 font-normal text-ink-muted">{hint}</span>}
    </Menu.Item>
  )
}

function More({ name, children }: { name: string; children: ReactNode }) {
  return (
    <Menu.SubmenuRoot>
      <Menu.SubmenuTrigger className={menuRow}>
        <span className="flex-1">{name}</span>
        <Icon name="next" />
      </Menu.SubmenuTrigger>
      <MenuPopup>{children}</MenuPopup>
    </Menu.SubmenuRoot>
  )
}

export function BoardMenu(props: BoardMenuProps) {
  const { place, nextField, look, isWatching, onClose, onAction } = props
  const { count, isGrouped, isLocked, hasLocked, canCrop } = look.things
  const list = (commands: Command[]) =>
    commands.map(({ name, action, key }) => (
      <Row key={action} name={name} hint={key} onClick={() => onAction(action)} />
    ))
  const hasPicked = count > 0 && !isWatching
  return (
    <Menu.Root open={Boolean(place)} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <MenuPopup anchor={place} nextField={nextField}>
        {hasPicked ? (
          <>
            {list([{ name: 'Duplicate', action: 'duplicateSelection', key: withCommand('D') }])}
            {isGrouped && list([{ name: 'Take the group apart', action: 'ungroup' }])}
            {!isGrouped &&
              count > 1 &&
              list([{ name: 'Group', action: 'group', key: withCommand('G') }])}
            {list([{ name: 'Put in a frame', action: 'wrapSelectionInFrame' }])}
            {canCrop && list([{ name: 'Crop', action: 'cropEditor' }])}
            {count > 1 && (
              <More name="Line up">
                {list(sides)}
                {count > 2 && list(spreads)}
              </More>
            )}
            <More name="Order">{list(layers)}</More>
            <More name="Flip">{list(flips)}</More>
            {list([{ name: isLocked ? 'Unlock' : 'Lock in place', action: 'toggleElementLock' }])}
          </>
        ) : (
          <>
            <Row name="Show everything" onClick={props.onShowEverything} />
            {!isWatching && (
              <>
                {list([{ name: 'Select everything', action: 'selectAll', key: withCommand('A') }])}
                {hasLocked && list([{ name: 'Unlock everything', action: 'unlockAllElements' }])}
              </>
            )}
          </>
        )}
        <Row name="Save as a picture" onClick={props.onSavePicture} />
        {hasPicked && list([{ name: 'Delete', action: 'deleteSelectedElements' }])}
      </MenuPopup>
    </Menu.Root>
  )
}
