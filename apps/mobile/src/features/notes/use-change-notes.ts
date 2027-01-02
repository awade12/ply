import { useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { useWork } from '../../shared/data/work.tsx'
import { openNote } from './open-note.ts'

export function useChangeNotes() {
  const { api, workspace } = useWork()
  const queryClient = useQueryClient()
  const reload = () => queryClient.invalidateQueries({ queryKey: ['documents'] })

  const create = useMutation({
    mutationFn: (parentId: string | null) =>
      readJson(
        api.workspaces[':organizationId'].documents.$post({
          param: { organizationId: workspace.id },
          json: { parentId },
        }),
      ),
    onSuccess: ({ id }) => {
      openNote(id)
      return reload()
    },
  })

  const remove = useMutation({
    mutationKey: ['delete-note'],
    mutationFn: (documentId: string) =>
      readJson(api.documents[':documentId'].$delete({ param: { documentId } })),
    onSuccess: reload,
  })

  return { create, remove }
}
