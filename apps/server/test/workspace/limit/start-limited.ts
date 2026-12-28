// Theo only sees App. Everything in Web, and the workspace's own notes, has the word zebra in it.
import { moveDays } from '@tracker/contract'
import { startTeam } from '../../change/start-team.ts'
import type { TestApp } from '../../support.ts'

export const secret = /zebra/i

export async function startLimited(app: TestApp) {
  const start = await startTeam(app)
  const { organizationId, team, send, cookie } = start
  const base = `/workspaces/${organizationId}`
  const post = async (path: string, body: unknown = {}, as = cookie) =>
    (await send(path, body, 'POST', as)).body
  const { user } = (await send('/auth/get-session')).body
  const theo = await start.addPerson('Theo')
  const web = await post('/teams', { organizationId, name: 'Zebra web', code: 'zeb' })
  const project = await post(`${base}/projects`, { name: 'Zebra site' })
  const shared = await post(`${base}/projects`, { name: 'Launch' })
  const label = await post(`${base}/labels`, { name: 'Bug', color: 'coral' })
  const write = async (path: string, title: string) => {
    const { id } = await post(path, { title })
    const content = {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: `${title} text` }] }],
    }
    await send(`/documents/${id}`, { title, content, version: 1 }, 'PUT')
    return id as string
  }
  const docId = await write(`/projects/${project.id}/documents`, 'Zebra plan')
  const noteId = await write(`${base}/documents`, 'Zebra note')
  const dueOn = moveDays(new Date().toISOString().slice(0, 10), 5)
  const hidden = await post(`/teams/${web.id}/issues`, {
    title: 'Zebra checkout',
    description: 'Zebra words',
    projectId: project.id,
    labelIds: [label.id],
    dueOn,
  })
  await post(`/teams/${web.id}/issues`, { title: 'Zebra banner', projectId: shared.id })
  const seen = await start.createIssue({ title: 'Fix the lock', projectId: shared.id })
  const issue = { title: 'Zebra bug', projectId: project.id }
  const template = await post(`/teams/${web.id}/templates`, { name: 'Zebra bug', issue })
  const view = await post(`/teams/${web.id}/views`, { name: 'Zebra view', filters: {} })
  await post(`/issues/${hidden.id}/comments`, { text: 'Zebra comment' })
  const { events } = (await send(`/teams/${web.id}/issues/${hidden.number}`)).body
  const setTeams = (teamIds: string[] | null, id = theo.id, as?: string) =>
    send(`${base}/members/${id}/teams`, { teamIds }, 'PUT', as)
  const limited = await setTeams([team.id])
  const read = (path: string) => send(path, undefined, 'GET', theo.cookie)
  return {
    ...start,
    ...{ base, post, theo, web, project, shared, docId, noteId, hidden, seen, template, view },
    ...{ ownerId: user.id as string, commentId: events.at(-1).id, setTeams, limited, read },
  }
}
