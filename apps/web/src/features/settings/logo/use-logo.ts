import { useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { api } from '../../../shared/api/client.ts'
import { workspacesQuery } from '../../team/workspace-queries.ts'

const route = api.workspaces[':organizationId'].logo

export function useLogo(organizationId: string) {
  const queryClient = useQueryClient()
  const param = { organizationId }
  const onSuccess = () => queryClient.invalidateQueries(workspacesQuery)
  const save = useMutation({
    mutationFn: (file: Blob) =>
      readJson(
        route.$post({ param }, { headers: { 'content-type': file.type }, init: { body: file } }),
      ),
    onSuccess,
  })
  const remove = useMutation({ mutationFn: () => readJson(route.$delete({ param })), onSuccess })
  return { save, remove }
}
