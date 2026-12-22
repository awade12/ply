import { queryOptions } from '@tanstack/react-query'
import { api, readJson } from '../../shared/api/client.ts'

const loadWorkspaces = () => readJson(api.workspaces.$get())

export const workspacesQuery = queryOptions({ queryKey: ['workspaces'], queryFn: loadWorkspaces })

export type Workspace = Awaited<ReturnType<typeof loadWorkspaces>>[number]
export type Team = Workspace['teams'][number]
export type Label = Workspace['labels'][number]
export type SavedView = Workspace['views'][number]
export type Person = Workspace['people'][number]
