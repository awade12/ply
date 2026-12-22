import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createDocument, documentsQuery } from '../../document/documents-query.ts'
import type { Menu } from '../menu-context.ts'
import { useGoTo } from './use-go-to.ts'

export function useCreateDocument(menu: Menu) {
  const goTo = useGoTo(menu)
  const organizationId = menu.context.workspace.id
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ projectId, title }: { projectId: string | null; title: string }) =>
      createDocument({ organizationId, projectId }, { title }),
    onSuccess: async ({ id }, { projectId }) => {
      await queryClient.invalidateQueries(documentsQuery({ organizationId, projectId }))
      await goTo.openDocument(projectId, id)
    },
  })
}
