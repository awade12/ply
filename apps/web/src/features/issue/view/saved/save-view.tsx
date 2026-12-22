import { useRef } from 'react'
import { PopoverWindow } from '../../../../shared/window/popover-window.tsx'
import type { SavedView, Team } from '../../../team/workspace-queries.ts'
import { filterLook } from '../filter/active-filters.tsx'
import type { FilterProps } from '../filter/filter-menu.tsx'
import { useFilters } from '../filter/use-filters.tsx'
import { isSameView, readFilters } from '../view-search.ts'
import { NameForm } from './name-form.tsx'
import { useCreateView, useUpdateView } from './view-queries.ts'

type SaveViewProps = FilterProps & { team: Team; view?: SavedView }

export function SaveView({ view, ...props }: SaveViewProps) {
  if (!view) return <SaveNewView {...props} label="Save view" />
  if (isSameView(props.search, view.filters)) return null
  return (
    <>
      <SaveChanges view={view} search={props.search} />
      <SaveNewView {...props} label="Save as new view" />
    </>
  )
}

function SaveChanges({ view, search }: { view: SavedView } & Pick<FilterProps, 'search'>) {
  const update = useUpdateView(view.id)
  return (
    <button
      type="button"
      disabled={update.isPending}
      onClick={() => update.mutate({ filters: readFilters(search) })}
      className={`${filterLook} text-ink!`}
    >
      {update.error ? 'Not saved. Try again' : 'Save changes'}
    </button>
  )
}

type SaveNewViewProps = Omit<SaveViewProps, 'view'> & { label: string }

function SaveNewView({ team, context, search, onChange, label }: SaveNewViewProps) {
  const field = useRef<HTMLInputElement>(null)
  const create = useCreateView(team.id, (view) => onChange({ ...search, view }))
  const names = useFilters(context).flatMap(
    ({ key, choices }) => choices.find(({ value }) => value === search[key])?.label ?? [],
  )
  return (
    <PopoverWindow
      label={label}
      firstField={field}
      className="w-72"
      trigger={
        <button type="button" className={`${filterLook} text-ink!`}>
          {label}
        </button>
      }
    >
      {(close) => (
        <NameForm
          field={field}
          startName={names.join(', ').slice(0, 60)}
          error={create.error}
          isBusy={create.isPending}
          onSave={(name) =>
            create.mutate({ name, filters: readFilters(search) }, { onSuccess: close })
          }
        />
      )}
    </PopoverWindow>
  )
}
