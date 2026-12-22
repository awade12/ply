import type { IssueStatus } from '@tracker/contract'
import { IssueBoard } from '../board/issue-board.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { IssueList } from '../list/issue-list.tsx'
import { SelectionBar } from '../select/selection-bar.tsx'
import { SelectionProvider, useSelection } from '../select/selection-context.tsx'
import { filterIssues, type ViewSearch } from './view-search.ts'

type IssueViewProps = {
  issues: Issue[]
  context: IssueContext
  search: ViewSearch
  onCreate: (status: IssueStatus) => void
}

export function IssueView({ issues, ...view }: IssueViewProps) {
  const shown = filterIssues(issues, view.search)
  return (
    <SelectionProvider issues={shown}>
      <ShownIssues issues={shown} {...view} />
      <SelectionBar context={view.context} />
    </SelectionProvider>
  )
}

function ShownIssues({ issues, context, search, onCreate }: IssueViewProps) {
  const { selected } = useSelection()
  if (search.layout === 'board') {
    return (
      <IssueBoard
        issues={issues}
        context={context}
        scope={search.scope ?? 'all'}
        onCreate={onCreate}
      />
    )
  }
  if (issues.length === 0) {
    return <p className="px-5 py-10 font-normal text-ink-muted">No issues match this view.</p>
  }
  return (
    <div className={selected.length > 0 ? 'pb-20' : ''}>
      <IssueList issues={issues} context={context} onCreate={onCreate} />
    </div>
  )
}
