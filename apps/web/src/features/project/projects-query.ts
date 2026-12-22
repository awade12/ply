import { queryOptions } from '@tanstack/react-query'
import type { CreateProjectInput, UpdateProjectInput } from '@tracker/contract'
import { api, readJson } from '../../shared/api/client.ts'

const route = api.workspaces[':organizationId'].projects

const loadProjects = (organizationId: string) => readJson(route.$get({ param: { organizationId } }))

export type Project = Awaited<ReturnType<typeof loadProjects>>[number]

export const projectsQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['projects', organizationId],
    queryFn: () => loadProjects(organizationId),
  })

export const createProject = (organizationId: string, json: CreateProjectInput) =>
  readJson(route.$post({ param: { organizationId }, json }))

export const updateProject = (projectId: string, json: UpdateProjectInput) =>
  readJson(api.projects[':projectId'].$patch({ param: { projectId }, json }))
