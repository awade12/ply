import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useProjectChoices } from '../../project/project-tag.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { arrangeDocument, documentsQuery } from '../documents-query.ts'

type Moving = { documentId: string; projectId: string | null; workspace: Workspace }

export function useMoveDocument({ documentId, projectId, workspace }: Moving) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const projects = useProjectChoices(workspace).filter(({ value }) => value !== null)
  const notes = { value: null, label: 'Notes', mark: <Icon name="document" /> }
  const places = [...(workspace.isLimited ? [] : [notes]), ...projects].filter(
    ({ value }) => value !== projectId,
  )

  const move = useMutation({
    mutationFn: (chosen: string | null) => arrangeDocument(documentId, { projectId: chosen }),
    onSuccess: async (_saved, chosen) => {
      const search = { doc: documentId }
      const place = { organizationId: workspace.id, projectId: chosen }
      await queryClient.fetchQuery({ ...documentsQuery(place), staleTime: 0 })
      if (chosen) {
        const params = { workspace: workspace.slug, project: chosen }
        await navigate({ to: '/$workspace/projects/$project/docs', params, search })
      } else {
        await navigate({ to: '/$workspace/notes', params: { workspace: workspace.slug }, search })
      }
      await queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
  })

  return { places, move }
}
