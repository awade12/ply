import { Icon } from '../../../../shared/ui/icon.tsx'
import type { FilterProps } from './filter-menu.tsx'
import { useFilters } from './use-filters.tsx'

export const filterLook =
  'flex h-7 shrink-0 items-center gap-2 rounded-[7px] px-2 text-ink-soft transition-colors hover:bg-chip hover:text-ink'

export function ActiveFilters({ context, search, onChange }: FilterProps) {
  const active = useFilters(context).filter(({ key }) => search[key])
  return (
    <>
      {active.map(({ key, name, choices, unknown }) => {
        const { label, mark } = choices.find(({ value }) => value === search[key]) ?? unknown
        return (
          <button
            key={key}
            type="button"
            aria-label={`Remove filter, ${name}: ${label}`}
            title="Remove filter"
            onClick={() => onChange({ ...search, [key]: undefined })}
            className={filterLook}
          >
            {mark}
            {label}
            <Icon name="close" className="size-3.5 text-ink-muted" />
          </button>
        )
      })}
      {active.length > 1 && (
        <button
          type="button"
          onClick={() => onChange({ layout: search.layout, scope: search.scope })}
          className={filterLook}
        >
          Clear all
        </button>
      )}
    </>
  )
}
