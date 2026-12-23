import type { QueryClient } from '@tanstack/react-query'

const workKeys = [
  'workspaces',
  'agents',
  'members',
  'invites',
  'issues',
  'issue',
  'moves',
  'unsorted',
  'unsorted-counts',
  'recap',
  'cycles',
  'projects',
  'documents',
  'document',
  'templates',
  'deleted',
]

export const reloadWork = (client: QueryClient) =>
  Promise.all(workKeys.map((key) => client.invalidateQueries({ queryKey: [key] })))
