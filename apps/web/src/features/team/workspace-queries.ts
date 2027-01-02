import { queryOptions } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { api } from '../../shared/api/client.ts'

const loadWorkspaces = () => readJson(api.workspaces.$get())

export const workspacesQuery = queryOptions({ queryKey: ['workspaces'], queryFn: loadWorkspaces })
