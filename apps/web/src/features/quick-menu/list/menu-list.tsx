// Pressing Enter while results are still loading waits for them, so it never opens an old one.
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { Menu } from '../menu-context.ts'
import { type MenuGroup, type MenuRow, MenuRowButton } from './menu-row.tsx'

type MenuListProps = {
  menu: Pick<Menu, 'close' | 'onBack'>
  label: string
  placeholder: string
  lead?: ReactNode
  words: string
  onWords: (words: string) => void
  groups: MenuGroup[]
  message?: ReactNode
  isBusy?: boolean
  hints: string[]
  onPick?: () => void
  renderBelow?: (active: MenuRow | undefined) => ReactNode
}

const describeGroup = (title?: string) => ({ role: 'group', 'aria-label': title })

const keepInView = (row: HTMLElement | null) => row?.scrollIntoView({ block: 'nearest' })

export function MenuList(props: MenuListProps) {
  const { menu, label, placeholder, lead, words, onWords, message, isBusy = false } = props
  const { hints, onPick, renderBelow } = props
  const groups = props.groups.filter(({ rows }) => rows.length > 0)
  const rows = groups.flatMap((group) => group.rows)
  const [index, setIndex] = useState(0)
  const active = Math.min(index, Math.max(0, rows.length - 1))
  const activeRow = rows[active]
  const isActWaiting = useRef(false)
  const field = useRef<HTMLInputElement>(null)
  const listId = useId()

  useEffect(() => field.current?.focus(), [])

  useEffect(() => {
    if (isBusy || !isActWaiting.current) return
    isActWaiting.current = false
    activeRow?.act()
  })

  function handleKey(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return
    const count = Math.max(1, rows.length)
    if (event.key === 'ArrowDown') setIndex((active + 1) % count)
    else if (event.key === 'ArrowUp') setIndex((active - 1 + count) % count)
    else if (event.key === 'Enter' && !event.repeat) {
      if (isBusy) isActWaiting.current = true
      else activeRow?.act()
    } else if (event.key === 'Tab' && !event.shiftKey && activeRow?.showActions && !isBusy) {
      activeRow.showActions()
    } else return
    event.preventDefault()
  }

  return (
    <>
      <div className="flex h-15 shrink-0 items-center gap-3 pr-5 pl-5">
        {menu.onBack ? (
          <Button
            look="bare"
            size="icon"
            aria-label="Back"
            onClick={menu.onBack}
            className="-mx-1.5"
          >
            <Icon name="back" />
          </Button>
        ) : (
          <Icon name="search" className="text-ink-muted" />
        )}
        {lead && <span className="shrink-0 text-base text-ink-soft">{lead}</span>}
        <input
          ref={field}
          data-menu-field
          role="combobox"
          aria-label={label}
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={activeRow && `${listId}-${active}`}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          value={words}
          maxLength={200}
          onChange={(event) => {
            isActWaiting.current = false
            setIndex(0)
            onWords(event.target.value)
          }}
          onKeyDown={handleKey}
          className="min-w-0 flex-1 bg-transparent text-base font-normal outline-none placeholder:text-ink-muted"
        />
        <Button look="bare" onClick={menu.close} className="-mr-3 sm:hidden">
          Cancel
        </Button>
      </div>
      <div
        id={listId}
        role="listbox"
        aria-label={label}
        className="scroll-fade min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2 sm:max-h-[min(480px,60vh)]"
      >
        {message && <p className="px-3 pt-1 pb-2 font-normal text-ink-soft">{message}</p>}
        {groups.map(({ title, rows: groupRows }) => (
          <div key={title ?? groupRows[0]?.id} {...describeGroup(title)} className="not-last:mb-2">
            {title && (
              <p className="truncate px-3 pt-1.5 pb-1 font-normal text-ink-muted">{title}</p>
            )}
            {groupRows.map((row) => {
              const place = rows.indexOf(row)
              return (
                <MenuRowButton
                  key={row.id}
                  id={`${listId}-${place}`}
                  ref={place === active ? keepInView : undefined}
                  row={row}
                  isActive={place === active}
                  onPoint={onPick ? undefined : () => setIndex(place)}
                  onClick={() => {
                    setIndex(place)
                    if (onPick) onPick()
                    else row.act()
                  }}
                />
              )
            })}
          </div>
        ))}
      </div>
      {renderBelow?.(activeRow)}
      <p className="flex h-10 shrink-0 items-center gap-5 px-5 text-xs font-normal text-ink-muted max-sm:hidden">
        {hints.map((hint) => (
          <span key={hint}>{hint}</span>
        ))}
      </p>
    </>
  )
}
