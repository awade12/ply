import type { Environment } from '../../environment.ts'

export const connectionScopes = ['openid', 'profile', 'offline_access']

export const findMcpAddress = ({ APP_URL }: Pick<Environment, 'APP_URL'>) =>
  new URL('/api/mcp', APP_URL).href
