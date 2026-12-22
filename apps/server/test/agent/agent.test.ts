import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'
import { connect, startWork } from './connect-agent.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

describe('agents', () => {
  it('reads an issue, works on it and passes it back', async () => {
    const { agent, giveIssue, issues, read, userId } = await startWork(app)
    const { number } = await giveIssue('Fix the lock')
    const { client, call } = await connect(app, agent.key)
    expect(client.getInstructions()).toContain('list_my_moves')
    expect((await client.listTools()).tools.map(({ name }) => name)).toContain('create_doc')

    expect((await call('list_my_moves')).text).toContain('Fix the lock')
    const issue = `app-${number}`
    expect(JSON.parse((await call('read_issue', { issue })).text).passedBy).toMatch(/^sana/i)
    await call('update_issue', { issue, status: 'in-progress' })
    await call('add_comment', { issue, text: 'Found it' })
    const passed = await call('pass_issue', { issue, note: 'Please check the lock' })
    expect(passed.isError).toBe(false)

    const { issue: after, events } = await read(`${issues}/${number}`)
    expect(after).toMatchObject({
      holderId: userId,
      passerId: agent.id,
      nextStep: 'Please check the lock',
      status: 'in-progress',
    })
    const own = events.filter(({ actorId }: { actorId: string }) => actorId === agent.id)
    expect(own.map(({ kind }: { kind: string }) => kind)).toEqual([
      'status-changed',
      'commented',
      'issue-passed',
    ])
    expect((await call('add_comment', { issue, text: 'One more' })).isError).toBe(true)
  })

  it('cannot finish an issue, or touch one it does not hold', async () => {
    const { agent, giveIssue, issues, post, read, userId } = await startWork(app)
    const mine = await giveIssue('Mine')
    const other = await post(issues, { title: 'Not mine', holderId: userId })
    const { call } = await connect(app, agent.key)
    const attempts = await Promise.all([
      call('update_issue', { issue: `APP-${mine.number}`, status: 'done' }),
      call('update_issue', { issue: `APP-${other.number}`, status: 'backlog' }),
      call('delete_issue', { issue: `APP-${other.number}` }),
      call('pass_issue', { issue: `APP-${mine.number}`, note: 'Hi', to: 'Nobody' }),
    ])
    expect(attempts.map(({ isError }) => isError)).toEqual([true, true, true, true])
    const statuses = (await read(issues)).map(({ status }: { status: string }) => status)
    expect(statuses).toEqual(['todo', 'todo'])
  })

  it('creates issues in the backlog, and sub-issues under its own move', async () => {
    const { agent, giveIssue, issues, organizationId, post, read, userId } = await startWork(app)
    const project = await post(`/workspaces/${organizationId}/projects`, { name: 'Locks' })
    await post(`/workspaces/${organizationId}/labels`, { name: 'Bug', color: 'coral' })
    const parent = await giveIssue('Parent')
    const other = await post(issues, { title: 'Not mine', holderId: userId })
    const { call } = await connect(app, agent.key)

    const first = await call('create_issue', { title: 'Jams', labels: ['bug'], project: 'locks' })
    const { created } = JSON.parse(first.text)
    const { issue, events } = await read(`${issues}/${created.name.split('-')[1]}`)
    expect(issue).toMatchObject({
      status: 'backlog',
      holderId: null,
      projectId: project.id,
      creatorId: agent.id,
    })
    expect(issue.labelIds).toHaveLength(1)
    expect(events[0].actorId).toBe(agent.id)

    const { user } = await read('/auth/get-session')
    const parentName = `APP-${parent.number}`
    await call('create_issue', { title: 'Step', parent: parentName, giveTo: user.name })
    const { subIssues } = await read(`${issues}/${parent.number}`)
    expect(subIssues).toMatchObject([{ title: 'Step', holderId: userId, status: 'todo' }])

    const attempts = await Promise.all([
      call('create_issue', { title: 'A', parent: `APP-${other.number}` }),
      call('create_issue', { title: 'B', labels: ['Nope'] }),
      call('create_issue', { title: 'C', giveTo: 'Coding agent' }),
      call('create_issue', { title: '  ' }),
    ])
    expect(attempts.map(({ isError }) => isError)).toEqual([true, true, true, true])
    expect(attempts[1]?.text).toContain('Bug')
    expect(await read(issues)).toHaveLength(4)
  })

  it('never sees another workspace', async () => {
    const mine = await startWork(app)
    const theirs = await startWork(app)
    const { number } = await theirs.giveIssue('Secret walrus')
    const { call } = await connect(app, mine.agent.key)
    expect((await call('search', { words: 'walrus' })).text).toBe('Nothing matches.')
    expect((await call('read_issue', { issue: `APP-${number}` })).isError).toBe(true)
  })

  it('stops at once when disconnected and gives its issues back', async () => {
    const { agent, cookie, giveIssue, issues, organizationId, post, read, userId } =
      await startWork(app)
    const { number, id } = await giveIssue('Half done')
    const { call } = await connect(app, agent.key)
    await app.send(`/api/agents/${agent.id}/key`, undefined, cookie, 'DELETE')

    await expect(call('list_my_moves')).rejects.toThrow()
    expect((await read(`${issues}/${number}`)).issue.holderId).toBe(userId)
    const refused = await app.send(`/api/issues/${id}/pass`, { holderId: agent.id }, cookie)
    expect(refused.status).toBe(422)

    const { key } = await post(`/agents/${agent.id}/key`)
    expect((await (await connect(app, key)).call('list_my_moves')).text).toContain('Nothing')
    const [listed] = await read(`/workspaces/${organizationId}/agents`)
    expect(listed).toMatchObject({ name: 'Coding agent', isConnected: true })
    expect(JSON.stringify(listed)).not.toContain('tracker_')
  })

  it('is hidden from outsiders, the member list and the sign-in page', async () => {
    const { agent, organizationId, read } = await startWork(app)
    const { cookie } = await app.signIn('Outsider')
    const attempts = await Promise.all([
      app.send(`/api/workspaces/${organizationId}/agents`, undefined, cookie),
      app.send(`/api/workspaces/${organizationId}/agents`, { name: 'Spy' }, cookie),
      app.send(`/api/agents/${agent.id}/key`, {}, cookie),
      app.send(`/api/agents/${agent.id}/key`, undefined, cookie, 'DELETE'),
    ])
    expect(attempts.map(({ status }) => status)).toEqual([404, 404, 404, 404])
    expect(await read(`/workspaces/${organizationId}/members`)).toHaveLength(1)
    const response = await app.signInAs(`${agent.id}@agents.invalid`)
    expect(response.headers.getSetCookie().join()).not.toContain('session_token')
  })
})
