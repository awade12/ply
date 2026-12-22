import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import type { TestApp } from '../support.ts'

const address = 'http://localhost:5173/api/mcp'

export async function connect(app: TestApp, key: string) {
  const client = new Client({ name: 'test', version: '1.0.0' })
  const transport = new StreamableHTTPClientTransport(new URL(address), {
    fetch: async (url, init) => app.request(String(url), init),
    requestInit: { headers: { authorization: `Bearer ${key}` } },
  })
  await client.connect(transport)
  const call = async (name: string, input: Record<string, unknown> = {}) => {
    const { content, isError } = await client.callTool({ name, arguments: input })
    const [first] = content
    return { text: first?.type === 'text' ? first.text : '', isError: Boolean(isError) }
  }
  return { client, call }
}

export async function startWork(app: TestApp) {
  const { cookie } = await app.signIn('Sana')
  const { organizationId, team } = await app.createWorkspace(cookie)
  const read = async (path: string) => (await app.send(`/api${path}`, undefined, cookie)).json()
  const post = async (path: string, body: unknown = {}) =>
    (await app.send(`/api${path}`, body, cookie)).json()
  const { user } = await read('/auth/get-session')
  const agent = await post(`/workspaces/${organizationId}/agents`, { name: 'Coding agent' })
  const issues = `/teams/${team.id}/issues`
  const giveIssue = (title: string) => post(issues, { title, holderId: agent.id })
  return { agent, cookie, giveIssue, issues, organizationId, post, read, userId: user.id }
}
