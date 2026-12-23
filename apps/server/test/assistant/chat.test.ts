import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'
import { startAssistant } from './start-chat.ts'
import { say, startClaude, use } from './start-claude.ts'

let app: TestApp
let claude: Awaited<ReturnType<typeof startClaude>>
beforeAll(async () => {
  claude = await startClaude()
  app = await startTestApp({ claudeUrl: claude.url })
})
afterAll(async () => {
  claude.stop()
  await app.stop()
})

const lastSent = () => {
  const request = claude.sent.at(-1)
  if (!request) throw new Error('Nothing was sent')
  return request
}

describe('asking the Ply agent', () => {
  it('makes an issue as the person, and history says how', async () => {
    const { ask, read, issues, change } = await startAssistant(app)
    claude.willAnswer(use('create_issue', { title: 'Fix the lock' }), say('I made one issue.'))
    const { chat, news } = await ask('Turn this into an issue', 'the note “Launch”')

    expect(chat?.entries).toMatchObject([
      { kind: 'ask', text: 'Turn this into an issue' },
      { kind: 'step', state: 'done', issue: { name: 'APP-1', title: 'Fix the lock' } },
      { kind: 'reply', text: 'I made one issue.' },
    ])
    expect(chat).toMatchObject({ questions: [], isUnfinished: false })
    expect(news).toContainEqual({ text: 'I made one issue.' })
    expect(JSON.stringify(lastSent().messages[0])).toContain('the note “Launch”')
    const [made] = await read(issues)
    expect(made).toMatchObject({ title: 'Fix the lock' })
    const { events } = await read(`${issues}/${made.number}`)
    expect(events[0]).toMatchObject({ through: 'Ply agent' })
    expect((await change('GET', '/chat')).body).toEqual(chat)
  })

  it('only ever adds to what it sent before', async () => {
    const { ask, change } = await startAssistant(app)
    claude.willAnswer(use('read_workspace', {}), say('One team.'), say('You’re welcome.'))
    await ask('Which teams are there?')
    const before = lastSent()
    await change('PATCH', '', { asksFirst: true })
    await ask('Thanks')
    const after = lastSent()
    expect(after.system).toBe(before.system)
    expect(after.tools).toEqual(before.tools)
    expect(after.messages.slice(0, before.messages.length)).toEqual(before.messages)
    expect(after.messages[1]?.content[0]).toMatchObject({ signature: 'signed-read_workspace' })
  })

  it('answers with the model the person picked, even in the middle of a chat', async () => {
    const { ask, change } = await startAssistant(app)
    await ask('Hi')
    expect(lastSent()).toMatchObject({ model: 'claude-opus-5-6', fallbacks: 'default' })
    const before = lastSent()
    const picked = await change('PATCH', '', { model: 'claude-haiku-5-5' })
    expect(picked.body).toMatchObject({ model: 'claude-haiku-5-5', asksFirst: false })
    const { chat } = await ask('Hi again')
    expect(chat?.entries).toHaveLength(4)
    expect(lastSent().model).toBe('claude-haiku-5-5')
    expect(lastSent()).not.toHaveProperty('fallbacks')
    expect(lastSent().system).toBe(before.system)
    expect((await change('PATCH', '', { model: 'something-else' })).status).toBe(400)
  })

  it('waits for a yes before it deletes', async () => {
    const { ask, answer, giveIssue, read, issues } = await startAssistant(app)
    await giveIssue('Old login page')
    claude.willAnswer(use('delete_issue', { issue: 'APP-1' }))
    const { chat } = await ask('Delete APP-1')
    expect(chat?.questions).toMatchObject([
      { id: 'delete_issue', yes: 'Delete APP-1', text: expect.stringContaining('Old login page') },
    ])
    expect(await read(issues)).toHaveLength(1)

    claude.willAnswer(say('It’s gone.'))
    const answered = await answer({ delete_issue: true })
    expect(answered.chat?.questions).toEqual([])
    expect(await read(issues)).toHaveLength(0)
    expect((await answer({ delete_issue: true })).error).toContain('already answered')
  })

  it('leaves things alone after a no, or when another question comes first', async () => {
    const { ask, answer, giveIssue, read, issues } = await startAssistant(app)
    await giveIssue('Keep me')
    claude.willAnswer(
      use('update_issue', { issue: 'APP-1', status: 'done' }, 'first'),
      say('Fine.'),
    )
    expect((await ask('Is APP-1 done?')).chat?.questions[0]?.text).toContain('as done?')
    const { chat } = await answer({ first: false })
    expect(chat?.entries.at(-2)).toMatchObject({ state: 'declined' })

    claude.willAnswer(use('delete_issue', { issue: 'APP-1' }, 'second'), say('Sure.'))
    await ask('Delete it')
    await ask('What is the weather?')
    expect(lastSent().messages.at(-1)?.content[0]).toMatchObject({
      type: 'tool_result',
      tool_use_id: 'second',
      is_error: true,
    })
    expect((await read(issues))[0]).toMatchObject({ title: 'Keep me', status: 'todo' })
  })

  it('asks before it puts something on the roadmap', async () => {
    const { ask, giveIssue, read, issues } = await startAssistant(app)
    await giveIssue('Book ahead')
    claude.willAnswer(use('update_issue', { issue: 'APP-1', isOnRoadmap: true }, 'show'))
    expect((await ask('Put APP-1 on the roadmap')).chat?.questions).toHaveLength(1)
    expect((await read(issues))[0]).toMatchObject({ isOnRoadmap: false })
  })

  it('asks before every change when the person wants that', async () => {
    const { ask, answer, change, read, issues } = await startAssistant(app)
    await change('PATCH', '', { asksFirst: true })
    claude.willAnswer(use('search', { words: 'lock' }), use('create_issue', { title: 'Lock' }))
    const { chat } = await ask('Write it down')
    expect(chat?.entries).toMatchObject([
      { kind: 'ask' },
      { tool: 'search', about: 'lock', state: 'done' },
    ])
    expect(chat?.questions[0]?.details).toContainEqual({ label: 'Title', text: 'Lock' })
    expect(await read(issues)).toHaveLength(0)
    await answer({ create_issue: true })
    expect(await read(issues)).toHaveLength(1)
  })

  it('drops tools that were cut off, and can try again', async () => {
    const { ask, change, path, cookie } = await startAssistant(app)
    claude.willAnswer({ ...use('create_issue', { title: 'Half' }), reason: 'max_tokens' })
    expect((await ask('Do a lot')).error).toContain('too much at once')
    expect((await change('GET', '/chat')).body).toMatchObject({ isUnfinished: true })
    claude.willAnswer(say('Done now.'))
    const again = await app.send(`/api${path}/chat`, { kind: 'again' }, cookie)
    expect(await again.text()).toContain('Done now.')
    expect((await change('DELETE', '/chat')).body.entries).toEqual([])
  })

  it('stays in its own workspace', async () => {
    const other = await startAssistant(app)
    const { cookie } = await app.signIn('Imani')
    const { organizationId } = await app.createWorkspace(cookie)
    const secret = await app.send(
      `/api/workspaces/${organizationId}/notes`,
      { title: 'Private' },
      cookie,
    )
    const { id } = await secret.json()
    claude.willAnswer(use('read_doc', { doc: id }), say('I can’t find it.'))
    const { chat } = await other.ask('Read that')
    expect(chat?.entries[1]).toMatchObject({ kind: 'step', state: 'failed' })
  })
})
