import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '../../../shared/ui/button.tsx'
import { ChoiceMenu } from '../../../shared/ui/choice-menu.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useProjectChoices } from '../../project/project-tag.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { arrangeDocument, documentsQuery } from '../documents-query.ts'

export const tightOnPhones = '@max-xl:px-1.5'

type MoveDocumentProps = { documentId: string; projectId: string | null; workspace: Workspace }

export function MoveDocument({ documentId, projectId, workspace }: MoveDocumentProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const projects = useProjectChoices(workspace).filter(({ value }) => value !== null)
  const notes = { value: null, label: 'Notes, for everyone', mark: <Icon name="document" /> }
  const places = [notes, ...projects].filter(({ value }) => value !== projectId)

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

  if (places.length === 0) return null
  return (
    <>
      <ChoiceMenu
        trigger={
          <Button look="bare" className={tightOnPhones} disabled={move.isPending}>
            <Icon name="project" />
            Move
          </Button>
        }
        selected={projectId}
        choices={places}
        onChoose={(chosen) => move.mutate(chosen)}
      />
      {move.error && (
        <span role="alert" className="text-danger">
          {move.error.message}
        </span>
      )}
    </>
  )
}
