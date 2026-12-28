import { Link } from '@tanstack/react-router'
import { mergeAttributes, Node } from '@tiptap/core'
import { NodeViewWrapper, type ReactNodeViewProps, ReactNodeViewRenderer } from '@tiptap/react'
import { createContext, use } from 'react'
import { describeMissing } from '../../../issue/data/describe-holder.ts'
import { findTeamOf, type IssueContext } from '../../../issue/data/issue-context.ts'
import type { Issue } from '../../../issue/data/issue-queries.ts'
import { IssueFacts } from './issue-facts.tsx'
import { useLinkableIssues } from './use-linkable-issues.ts'

type BlockContext = { projectId: string | null; context: IssueContext }

export const IssueBlockContext = createContext<BlockContext | null>(null)

export const IssueBlock = Node.create({
  name: 'issueBlock',
  group: 'block',
  atom: true,
  addAttributes: () => ({
    issueId: {
      default: null,
      parseHTML: (element: HTMLElement) => element.dataset.issueId,
      renderHTML: ({ issueId }: { issueId?: string }) => ({ 'data-issue-id': issueId }),
    },
  }),
  parseHTML: () => [{ tag: 'div[data-issue-id]' }],
  renderHTML: ({ HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes)],
  addNodeView: () => ReactNodeViewRenderer(IssueBlockView),
})

function IssueBlockView({ node, selected }: ReactNodeViewProps) {
  const block = use(IssueBlockContext)
  return (
    <NodeViewWrapper
      data-change={node.attrs.change}
      className={`rounded-[10px] border bg-raised text-ui ${selected ? 'border-ink-muted' : 'border-line'}`}
    >
      {block && <LinkedIssue issueId={node.attrs.issueId} {...block} />}
    </NodeViewWrapper>
  )
}

function LinkedIssue({ issueId, projectId, context }: BlockContext & { issueId: string }) {
  const own = useLinkableIssues(projectId, context)
  const inProject = own?.find(({ id }) => id === issueId)
  if (inProject) return <IssueLine issue={inProject} context={context} />
  if (own && projectId) return <LinkedIssue issueId={issueId} projectId={null} context={context} />
  return (
    <p className="px-3.5 py-2.5 text-ink-muted">{own ? describeMissing(context) : 'Loading…'}</p>
  )
}

function IssueLine({ issue, context }: { issue: Issue; context: IssueContext }) {
  return (
    <Link
      to="/$workspace/$team/$number"
      params={{
        workspace: context.workspace.slug,
        team: findTeamOf(context, issue).code,
        number: String(issue.number),
      }}
      className="flex min-h-10 items-center gap-2.5 px-3.5 font-medium text-ink no-underline"
    >
      <IssueFacts issue={issue} context={context} />
    </Link>
  )
}
