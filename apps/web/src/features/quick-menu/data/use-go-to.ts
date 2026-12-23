import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { documentsQuery } from '../../document/documents-query.ts'
import type { SavedView } from '../../team/workspace-queries.ts'
import type { Menu } from '../menu-context.ts'

export function useGoTo({ context, close }: Menu) {
  const workspace = context.workspace.slug
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return {
    openIssue: (team: string, number: number | string) => {
      close()
      navigate({
        to: '/$workspace/$team/$number',
        params: { workspace, team, number: String(number) },
      })
    },
    openProject: (project: string) => {
      close()
      navigate({ to: '/$workspace/projects/$project', params: { workspace, project } })
    },
    openDocument: async (project: string | null, doc: string) => {
      close()
      await queryClient.fetchQuery(
        documentsQuery({ organizationId: context.workspace.id, projectId: project }),
      )
      if (!project) {
        await navigate({ to: '/$workspace/notes', params: { workspace }, search: { doc } })
        return
      }
      await navigate({
        to: '/$workspace/projects/$project/docs',
        params: { workspace, project },
        search: { doc },
      })
    },
    openView: (team: string, { id, filters }: SavedView) => {
      close()
      navigate({
        to: '/$workspace/$team',
        params: { workspace, team },
        search: { ...filters, view: id },
      })
    },
    openMoves: () => {
      close()
      navigate({ to: '/$workspace/your-move', params: { workspace } })
    },
    openProjects: () => {
      close()
      navigate({ to: '/$workspace/projects', params: { workspace } })
    },
    openNotes: () => {
      close()
      navigate({ to: '/$workspace/notes', params: { workspace } })
    },
    openSettings: () => {
      close()
      navigate({ to: '/$workspace/settings', params: { workspace } })
    },
    openImport: () => {
      close()
      navigate({ to: '/$workspace/settings/import', params: { workspace } })
    },
    openHelp: () => {
      close()
      navigate({ to: '/docs' })
    },
    openTeam: (team: string, page: 'issues' | 'cycle' | 'sort' | 'recap' | 'roadmap') => {
      close()
      const to = page === 'issues' ? '/$workspace/$team' : (`/$workspace/$team/${page}` as const)
      navigate({ to, params: { workspace, team } })
    },
  }
}
