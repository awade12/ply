import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { CreateTemplateInput } from '@tracker/contract'
import { api } from '../../shared/api/client.ts'

const loadTemplates = (organizationId: string) =>
  readJson(api.workspaces[':organizationId'].templates.$get({ param: { organizationId } }))

export type Template = Awaited<ReturnType<typeof loadTemplates>>[number]

export const templatesQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['templates', organizationId],
    queryFn: () => loadTemplates(organizationId),
    staleTime: 0,
  })

function useTemplateMutation<Input>(send: (input: Input) => Promise<unknown>, onDone?: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: send,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['templates'] })
      onDone?.()
    },
  })
}

type SavedTemplate = CreateTemplateInput & { id?: string; teamId: string }

export const useSaveTemplate = (onDone: () => void) =>
  useTemplateMutation(({ id, teamId, ...json }: SavedTemplate) => {
    if (id)
      return readJson(api.templates[':templateId'].$patch({ param: { templateId: id }, json }))
    return readJson(api.teams[':teamId'].templates.$post({ param: { teamId }, json }))
  }, onDone)

export const useDeleteTemplate = (onDone: () => void) =>
  useTemplateMutation(
    (templateId: string) =>
      readJson(api.templates[':templateId'].$delete({ param: { templateId } })),
    onDone,
  )

export const useSaveAsTemplate = (issueId: string) =>
  useTemplateMutation((name: string) =>
    readJson(api.issues[':issueId'].template.$post({ param: { issueId }, json: { name } })),
  )
