import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { findTeamOf, type IssueContext } from '../issue/data/issue-context.ts'
import { type Issue, issueQuery } from '../issue/data/issue-queries.ts'
import type { Project } from '../project/projects-query.ts'
import type { Workspace } from '../team/workspace-queries.ts'
import {
  deleteIssue,
  deleteProject,
  reloadAfterDeleting,
  restoreIssue,
  restoreProject,
} from './deleted-queries.ts'
import { useOfferUndo } from './undo-provider.tsx'

function describeIssue(name: string, { issueCount }: Issue['subIssueCounts']) {
  if (issueCount === 0) return `${name} deleted`
  return `${name} and ${issueCount} ${issueCount === 1 ? 'sub-issue' : 'sub-issues'} deleted`
}

export function useDeleteIssue(context: IssueContext) {
  const client = useQueryClient()
  const router = useRouter()
  const navigate = useNavigate()
  const offerUndo = useOfferUndo()

  return useMutation({
    mutationFn: (issue: Issue) => deleteIssue(issue.id),
    onSuccess: async (_deleted, issue) => {
      const { code } = findTeamOf(context, issue)
      const number = String(issue.number)
      const place = { workspace: context.workspace.slug, team: code }
      const page = { to: '/$workspace/$team/$number', params: { ...place, number } } as const
      const detail = client.getQueryData(issueQuery(issue.teamId, number).queryKey)
      if (router.matchRoute(page)) {
        const parent = detail?.parent
        await (parent
          ? navigate({ ...page, params: { ...place, number: String(parent.number) } })
          : navigate({ to: '/$workspace/$team', params: place }))
      }
      offerUndo({
        id: issue.id,
        text: describeIssue(`${code}-${number}`, issue.subIssueCounts),
        restore: () => restoreIssue(issue.id),
        open: () => navigate(page),
      })
      await reloadAfterDeleting(client)
    },
  })
}

export function useDeleteProject(workspace: Workspace) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const offerUndo = useOfferUndo()

  return useMutation({
    mutationFn: (project: Project) => deleteProject(project.id),
    onSuccess: async (_deleted, { id, name }) => {
      const params = { workspace: workspace.slug }
      await navigate({ to: '/$workspace/projects', params })
      offerUndo({
        id,
        text: `${name} deleted`,
        restore: () => restoreProject(id),
        open: () =>
          navigate({ to: '/$workspace/projects/$project', params: { ...params, project: id } }),
      })
      await reloadAfterDeleting(client)
    },
  })
}
