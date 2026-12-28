import type { ReactNode, Ref } from 'react'
import { Icon } from '../../../shared/ui/icon.tsx'

export type MenuRow = {
  id: string
  mark: ReactNode
  title: ReactNode
  note?: ReactNode
  line?: ReactNode
  end?: ReactNode
  isChosen?: boolean
  act: () => void
  showActions?: () => void
}

export type MenuGroup = { title?: string; rows: MenuRow[] }

type MenuRowProps = {
  ref?: Ref<HTMLButtonElement>
  id: string
  row: MenuRow
  isActive: boolean
  onPoint?: () => void
  onClick: () => void
}

const markSelected = (isActive: boolean) => ({ 'aria-selected': isActive })

export function MenuRowButton({ ref, id, row, isActive, onPoint, onClick }: MenuRowProps) {
  const { mark, title, note, line, end, isChosen } = row
  return (
    <button
      ref={ref}
      id={id}
      type="button"
      role="option"
      tabIndex={-1}
      {...markSelected(isActive)}
      onMouseMove={onPoint}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`flex min-h-10 w-full scroll-mt-9 scroll-mb-2 items-center gap-3 rounded-lg px-3 text-left max-sm:min-h-11 max-sm:py-1.5 ${isActive ? 'bg-chip' : ''}`}
    >
      {mark}
      <span className="flex min-w-0 flex-1 items-center gap-2.5 max-sm:flex-col max-sm:items-stretch max-sm:gap-0">
        <span className="min-w-0 truncate text-sm max-sm:text-[15px] max-sm:leading-5">
          {title}
        </span>
        {(note || line || end) && (
          <span className="flex min-w-0 items-center gap-2 font-normal text-ink-muted sm:contents">
            {note && (
              <span className="max-w-3/4 shrink-0 truncate font-normal text-ink-muted">{note}</span>
            )}
            {line && (
              <span className="min-w-0 shrink-[4] truncate font-normal text-ink-muted">{line}</span>
            )}
            {end && (
              <span className="min-w-0 truncate font-normal text-ink-muted sm:ml-auto sm:max-w-1/2 sm:shrink-0">
                {end}
              </span>
            )}
          </span>
        )}
      </span>
      {isChosen && <Icon name="check" className="text-ink" />}
    </button>
  )
}
