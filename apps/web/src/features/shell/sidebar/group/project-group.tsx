import { useState } from 'react'
import { ProjectMark } from '../../../project/project-tag.tsx'
import type { Project } from '../../../project/projects-query.ts'
import { HiddenMenu } from '../arrange/hidden-menu.tsx'
import { PlaceMenu } from '../arrange/place-menu.tsx'
import { SortList } from '../arrange/sort-list.tsx'
import type { Layout } from '../arrange/use-layout.ts'
import { SidebarLink } from '../sidebar-item.tsx'

const maxShown = 8

type ProjectGroupProps = {
  title: string
  projects: Project[]
  workspace: string
  layout: Layout
  onLeave: () => void
}

export function ProjectGroup(props: ProjectGroupProps) {
  const { title, projects, workspace, layout, onLeave } = props
  const [isLong, setIsLong] = useState(false)
  if (projects.length === 0) return null
  const visible = layout.arrange(projects).filter(({ id }) => !layout.isHidden(id))
  const ids = visible.map(({ id }) => id)
  const extraCount = visible.length - maxShown
  const shown = isLong ? visible : visible.slice(0, maxShown)
  const rest = ids.slice(shown.length)
  return (
    <section aria-label={title} className="mt-5">
      <h2 className="truncate px-2.5 pb-1.5 font-normal text-ink-muted">{title}</h2>
      <SortList
        items={shown}
        className="flex flex-col gap-0.5"
        onPlace={(placed) => layout.place([...placed, ...rest])}
      >
        {({ id, name, color }) => (
          <div
            data-glide
            className="group/place relative focus-within:[&>a]:pr-9 hover:[&>a]:pr-9 has-data-popup-open:[&>a]:pr-9 pointer-coarse:[&>a]:pr-9"
          >
            <SidebarLink
              mark={<ProjectMark color={color} />}
              to="/$workspace/projects/$project"
              params={{ workspace, project: id }}
              activeOptions={{ includeSearch: false }}
              draggable={false}
              onClick={onLeave}
            >
              <span className="truncate">{name}</span>
            </SidebarLink>
            <PlaceMenu id={id} name={name} ids={ids} layout={layout} />
          </div>
        )}
      </SortList>
      {extraCount > 0 && (
        <button
          type="button"
          data-glide
          aria-expanded={isLong}
          onClick={() => setIsLong(!isLong)}
          className="flex h-8 w-full items-center rounded-lg pl-10 font-normal text-ink-muted transition-colors hover:text-ink"
        >
          {isLong ? 'Show less' : `${extraCount} more`}
        </button>
      )}
      <HiddenMenu
        items={projects.filter(({ id }) => layout.isHidden(id))}
        onShow={layout.toggleHidden}
      />
    </section>
  )
}
