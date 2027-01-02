import { queryOptions } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { CreateProjectInput, UpdateProjectInput } from '@tracker/contract'
import { api } from '../../shared/api/client.ts'

const route = api.workspaces[':organizationId'].projects

export const projectsQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['projects', organizationId],
    queryFn: () => readJson(route.$get({ param: { organizationId } })),
  })

export const createProject = (organizationId: string, json: CreateProjectInput) =>
  readJson(route.$post({ param: { organizationId }, json }))

export const updateProject = (projectId: string, json: UpdateProjectInput) =>
  readJson(api.projects[':projectId'].$patch({ param: { projectId }, json }))
