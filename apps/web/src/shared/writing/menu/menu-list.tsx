import { motion } from 'motion/react'
import { type ReactNode, type Ref, useImperativeHandle } from 'react'
import { useHighlight } from '../../list/use-highlight.ts'

export type MenuHandle = { handleKey: (event: KeyboardEvent) => boolean }

export type MenuProps<Item> = {
  items: Item[]
  command: (item: Item) => void
  ref?: Ref<MenuHandle>
}

type MenuListProps<Item> = MenuProps<Item> & {
  label: string
  readKey: (item: Item) => string
  renderItem: (item: Item) => ReactNode
  startsGroup?: (item: Item) => boolean
}

export function MenuList<Item>(props: MenuListProps<Item>) {
  const { items, command, ref, label, readKey, renderItem, startsGroup } = props
  const choose = (index: number) => {
    const item = items[index]
    if (item) command(item)
  }
  const { active, activeRow, setIndex, handleKey } = useHighlight(items.length, choose)
  useImperativeHandle(ref, () => ({ handleKey }))
  if (items.length === 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: -4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      data-text-menu
      role="listbox"
      aria-label={label}
      className="relative max-h-80 w-80 max-w-[calc(100vw-2rem)] origin-top-left overflow-y-auto rounded-[11px] border border-line-strong bg-popup p-1.5 text-ui font-medium shadow-2xl shadow-black/60"
    >
      {items.map((item, index) => (
        <button
          key={readKey(item)}
          ref={index === active ? activeRow : undefined}
          type="button"
          role="option"
          tabIndex={-1}
          aria-selected={index === active}
          onMouseMove={() => setIndex(index)}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => command(item)}
          className={`flex h-9 w-full items-center gap-3 rounded-[7px] px-2.5 text-left ${index > 0 && startsGroup?.(item) ? 'mt-2.5' : ''} ${index === active ? 'bg-chip text-ink' : 'text-ink-soft'}`}
        >
          {renderItem(item)}
        </button>
      ))}
    </motion.div>
  )
}
