import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { describeEditor, type Project, pickDocs, type Workspace } from '@tracker/client'
import { PageMark } from '../../notes/look/page-mark.tsx'
import { documentsQuery } from '../documents-query.ts'

export function RecentDocs({ project, workspace }: { project: Project; workspace: Workspace }) {
  const { data: documents } = useSuspenseQuery(
    documentsQuery({ organizationId: workspace.id, projectId: project.id }),
  )
  const { title, shown } = pickDocs(documents)
  const params = { workspace: workspace.slug, project: project.id }
  const docs = '/$workspace/projects/$project/docs' as const
  return (
    <section>
      <h2 className="mb-1.5 flex justify-between text-[15px] leading-6 font-semibold">
        {title}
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
              <PageMark page={document} />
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
