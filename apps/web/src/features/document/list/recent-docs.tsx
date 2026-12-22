import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { Project } from '../../project/projects-query.ts'
import type { Workspace } from '../../team/workspace-queries.ts'
import { documentsQuery } from '../documents-query.ts'
import { describeEditor, documentIcons } from './document-list.tsx'

const maxDocs = 5

export function RecentDocs({ project, workspace }: { project: Project; workspace: Workspace }) {
  const { data: documents } = useSuspenseQuery(
    documentsQuery({ organizationId: workspace.id, projectId: project.id }),
  )
  const pinned = documents.filter(({ isPinned }) => isPinned)
  const shown = (pinned.length > 0 ? pinned : documents).slice(0, maxDocs)
  const params = { workspace: workspace.slug, project: project.id }
  const docs = '/$workspace/projects/$project/docs' as const
  return (
    <section>
      <h2 className="mb-1.5 flex justify-between text-[15px] leading-6 font-semibold">
        {pinned.length > 0 ? 'Pinned docs' : 'Docs'}
        <Link
          to={docs}
          params={params}
          className="text-ui font-medium text-ink-soft hover:text-ink"
        >
          All docs
        </Link>
      </h2>
      <ul className="-mx-2.5 flex flex-col gap-0.5">
        {shown.map((document) => (
          <li key={document.id}>
            <Link
              to={docs}
              params={params}
              search={{ doc: document.id }}
              className="flex h-10 items-center gap-2.5 rounded-lg px-2.5 transition-colors hover:bg-selected"
            >
              <Icon name={documentIcons[document.kind]} className="text-ink-soft" />
              <span className="min-w-0 flex-1 truncate">{document.title || 'Untitled'}</span>
              <span className="font-normal text-ink-soft">
                {describeEditor(document, workspace.people)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {shown.length === 0 && (
        <p className="py-1 font-normal text-ink-muted">
          Notes, plans and decisions for this project go here.
        </p>
      )}
    </section>
  )
}
