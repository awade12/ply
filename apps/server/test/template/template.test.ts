import { afterAll, beforeAll, expect, it } from 'vitest'
import { connect, startWork } from '../agent/connect-agent.ts'
import { startTeam } from '../change/start-team.ts'
import { startKey } from '../public-api/start-key.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

type Titled = { title: string }
const readTitles = (issues: Titled[]) => issues.map(({ title }) => title)

async function startTemplate() {
  const work = await startTeam(app)
  const theo = await work.addPerson('Theo')
  const { body: label } = await work.send(`/workspaces/${work.organizationId}/labels`, {
    name: 'Client',
    color: 'coral',
  })
  const source = await work.createIssue({
    title: 'New client',
    description: '- [x] Contract\n- [ ] Invoice',
    priority: 'high',
    labelIds: [label.id],
    subIssues: [{ title: 'Kickoff call', holderId: theo.id }, { title: 'Set up folder' }],
  })
  const saved = await work.send(`/issues/${source.id}/template`, { name: 'Client start' })
  const list = async (as?: string) =>
    work.send(`/workspaces/${work.organizationId}/templates`, undefined, undefined, as)
  return { ...work, theo, label, source, saved, list }
}

it('saves an issue with its sub-issues and starts a new one from it', async () => {
  const { saved, source, theo, label, list, createIssue, readIssue } = await startTemplate()
  expect(saved.status).toBe(201)
  expect(readTitles((await readIssue(source.number)).subIssues)).toEqual([
    'Kickoff call',
    'Set up folder',
  ])

  const [template] = (await list()).body
  expect(template).toMatchObject({
    name: 'Client start',
    issue: {
      title: 'New client',
      description: '- [ ] Contract\n- [ ] Invoice',
      priority: 'high',
      labelIds: [label.id],
      subIssues: [{ title: 'Kickoff call', holderId: theo.id }, { title: 'Set up folder' }],
    },
  })
  const made = await createIssue({ ...template.issue, title: 'Bakery', status: 'backlog' })
  const { issue, subIssues } = await readIssue(made.number)
  expect(issue).toMatchObject({ title: 'Bakery', labelIds: [label.id] })
  expect(subIssues).toMatchObject([
    { title: 'Kickoff call', holderId: theo.id, status: 'backlog' },
    { title: 'Set up folder', holderId: null },
  ])
})

it('changes and deletes, one name for each team', async () => {
  const { saved, source, send, list } = await startTemplate()
  const path = `/templates/${saved.body.id}`
  expect((await send(`/issues/${source.id}/template`, { name: 'client START' })).status).toBe(409)
  const issue = { title: 'Client', subIssues: [{ title: 'Say hello' }] }
  expect((await send(path, { name: 'Client', issue }, 'PATCH')).body).toMatchObject({
    name: 'Client',
    issue: { title: 'Client', priority: 'none', subIssues: [{ title: 'Say hello' }] },
  })
  const wrong = { issue: { title: 'Client', subIssues: [{ title: 'x', holderId: 'nobody' }] } }
  expect((await send(path, wrong, 'PATCH')).status).toBe(422)
  expect((await send(path, undefined, 'DELETE')).status).toBe(200)
  expect((await list()).body).toEqual([])
})

it('forgets labels and people that are gone', async () => {
  const { label, theo, organizationId, send, list } = await startTemplate()
  await send(`/labels/${label.id}`, undefined, 'DELETE')
  await send(`/workspaces/${organizationId}/members/${theo.id}`, undefined, 'DELETE')
  const [template] = (await list()).body
  expect(template.issue.labelIds).toEqual([])
  expect(template.issue.subIssues[0].holderId).toBeNull()
})

it('stays hidden from outsiders', async () => {
  const { saved, source, send, list } = await startTemplate()
  const { cookie } = await app.signIn('Stranger')
  expect((await list(cookie)).status).toBe(404)
  const path = `/templates/${saved.body.id}`
  expect((await send(path, { name: 'Mine' }, 'PATCH', cookie)).status).toBe(404)
  expect((await send(path, undefined, 'DELETE', cookie)).status).toBe(404)
  const copy = await send(`/issues/${source.id}/template`, { name: 'Mine' }, 'POST', cookie)
  expect(copy.status).toBe(404)
})

it('lets connected apps save and use one by name', async () => {
  const { agent } = await startWork(app)
  const { call } = await connect(app, agent.key)
  await call('create_issue', { title: 'New client', description: '- [ ] Contract' })
  await call('create_issue', { title: 'Kickoff call', parent: 'APP-1' })
  await call('save_template', { issue: 'APP-1', name: 'Client start' })
  const { teams } = JSON.parse((await call('read_workspace')).text)
  expect(teams[0].templates).toEqual(['Client start'])

  expect((await call('create_issue', { title: 'Bakery', template: 'client start' })).isError).toBe(
    false,
  )
  expect(JSON.parse((await call('read_issue', { issue: 'APP-3' })).text)).toMatchObject({
    title: 'Bakery',
    description: '- [ ] Contract',
    subIssues: [{ title: 'Kickoff call' }],
  })
  expect((await call('create_issue', { title: 'x', template: 'Nothing' })).isError).toBe(true)
  expect((await call('delete_template', { name: 'Client start' })).isError).toBe(false)
})

it('lets scripts send a template on as an issue', async () => {
  const { team, call } = await startKey(app)
  const issue = { title: 'New client', subIssues: [{ title: 'Kickoff call' }] }
  const made = await call('/templates', { teamId: team.id, name: 'Client start', issue })
  expect(made.status).toBe(201)
  const [template] = (await call('/templates')).body.data
  const created = await call('/issues', { ...template.issue, teamId: team.id, title: 'Bakery' })
  const parts = await call(`/issues?parentId=${created.body.id}`)
  expect(readTitles(parts.body.data)).toEqual(['Kickoff call'])
  const renamed = await call(`/templates/${template.id}`, { name: 'Client' }, 'PATCH')
  expect(renamed.body).toMatchObject({ name: 'Client', issue: { title: 'New client' } })
  expect((await call(`/templates/${template.id}`, undefined, 'DELETE')).status).toBe(204)
})
