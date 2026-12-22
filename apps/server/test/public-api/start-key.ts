import { startTeam } from '../change/start-team.ts'
import type { TestApp } from '../support.ts'

export async function startKey(app: TestApp, request = app.request, prefix = '/api/v1') {
  const start = await startTeam(app)
  const keys = `/workspaces/${start.organizationId}/keys`
  const { body } = await start.send(keys, { name: 'Night script' })
  const key: string = body.key

  const fetchRaw = async (path: string, input?: unknown, method = input ? 'POST' : 'GET') =>
    request(`http://localhost:5173${prefix}${path}`, {
      method,
      headers: { authorization: `Bearer ${key}` },
      body: input ? JSON.stringify(input) : undefined,
    })
  const call = async (path: string, input?: unknown, method?: string) => {
    const response = await fetchRaw(path, input, method)
    const text = await response.text()
    return { status: response.status, body: text ? JSON.parse(text) : null }
  }
  return { ...start, keys, key, call, fetchRaw }
}
