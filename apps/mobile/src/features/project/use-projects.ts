import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { type Project, readJson } from '@tracker/client'
import type { UpdateProjectInput } from '@tracker/contract'
import { projectsQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'

export function useProjects() {
  const { api, workspace } = useWork()
  return useQuery(projectsQuery(api, workspace.id))
}

export function useChangeProject(projectId: string) {
  const { api, workspace } = useWork()
  const client = useQueryClient()
  const { queryKey } = projectsQuery(api, workspace.id)
  return useMutation({
    mutationKey: ['change-project'],
    mutationFn: (json: UpdateProjectInput) =>
      readJson(api.projects[':projectId'].$patch({ param: { projectId }, json })),
    onMutate: async (change) => {
      await client.cancelQueries({ queryKey })
      client.setQueryData<Project[]>(queryKey, (projects) =>
        projects?.map((project) =>
          project.id === projectId ? { ...project, ...change } : project,
        ),
      )
    },
    onSettled: () => client.invalidateQueries({ queryKey }),
  })
}
