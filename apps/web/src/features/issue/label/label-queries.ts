import { useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { CreateLabelInput, UpdateLabelInput } from '@tracker/contract'
import { api } from '../../../shared/api/client.ts'

const route = api.labels[':labelId']

function useReload() {
  const queryClient = useQueryClient()
  return (...keys: string[]) =>
    Promise.all(keys.map((key) => queryClient.invalidateQueries({ queryKey: [key] })))
}

export function useCreateLabel(organizationId: string, onCreated: (labelId: string) => void) {
  const reload = useReload()
  return useMutation({
    mutationFn: (json: CreateLabelInput) =>
      readJson(api.workspaces[':organizationId'].labels.$post({ param: { organizationId }, json })),
    onSuccess: async ({ id }) => {
      await reload('workspaces')
      onCreated(id)
    },
  })
}

export function useUpdateLabel(labelId: string, onSaved: () => void) {
  const reload = useReload()
  return useMutation({
    mutationFn: (json: UpdateLabelInput) => readJson(route.$patch({ param: { labelId }, json })),
    onSuccess: async () => {
      await reload('workspaces')
      onSaved()
    },
  })
}

export function useDeleteLabel(labelId: string, onDeleted: () => void) {
  const reload = useReload()
  return useMutation({
    mutationFn: () => readJson(route.$delete({ param: { labelId } })),
    onSuccess: async () => {
      await reload('workspaces', 'issues', 'issue', 'moves')
      onDeleted()
    },
  })
}
