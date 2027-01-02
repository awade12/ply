import { useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { CreateViewInput, UpdateViewInput } from '@tracker/contract'
import { api } from '../../../../shared/api/client.ts'

const route = api.views[':viewId']

function useReload() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['workspaces'] })
}

export function useCreateView(teamId: string, onCreated: (viewId: string) => void) {
  const reload = useReload()
  return useMutation({
    mutationFn: (json: CreateViewInput) =>
      readJson(api.teams[':teamId'].views.$post({ param: { teamId }, json })),
    onSuccess: async ({ id }) => {
      await reload()
      onCreated(id)
    },
  })
}

export function useUpdateView(viewId: string, onSaved?: () => void) {
  const reload = useReload()
  return useMutation({
    mutationFn: (json: UpdateViewInput) => readJson(route.$patch({ param: { viewId }, json })),
    onSuccess: async () => {
      await reload()
      onSaved?.()
    },
  })
}

export function useDeleteView(viewId: string, onDeleted: () => void) {
  const reload = useReload()
  return useMutation({
    mutationFn: () => readJson(route.$delete({ param: { viewId } })),
    onSuccess: async () => {
      onDeleted()
      await reload()
    },
  })
}
