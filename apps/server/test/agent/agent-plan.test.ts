import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'
import { connect, startWork } from './connect-agent.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startPlanning() {
  const work = await startWork(app)
  const { call } = await connect(app, work.agent.key)
  const ask = async (name: string, input: Record<string, unknown> = {}) => {
    const { text, isError } = await call(name, input)
    if (isError) throw new Error(text)
    return text.startsWith('{') || text.startsWith('[') ? JSON.parse(text) : text
  }
  await ask('create_project', { name: 'Locks' })
  return { ...work, call, ask }
}

describe('agents planning work', () => {
  it('runs projects, labels and cycles', async () => {
    const { ask, call, issues, read } = await startPlanning()
    await ask('update_project', { project: 'locks', newName: 'Door locks', lead: 'Sana' })
    await ask('create_label', { name: 'Bug' })
    await ask('update_label', { label: 'bug', newName: 'Fault' })
    expect(await ask('start_cycle', { startsOn: '2026-01-05', weeks: 1 })).toContain('2026-01-11')
    await ask('create_issue', { title: 'Planned', project: 'Door locks', inCurrentCycle: true })
    await ask('create_issue', { title: 'Later' })
    await ask('update_issue', { issue: 'APP-2', labels: ['Fault'], priority: 'high' })

    const place = await ask('read_workspace')
    expect(place).toMatchObject({ labels: ['Fault'], projects: [{ name: 'Door locks' }] })
    expect(place.teams[0].currentCycle.number).toBe(1)
    const names = async (filters: Record<string, unknown>) =>
      JSON.stringify(await ask('list_issues', filters))
    expect(await names({ inCurrentCycle: true })).not.toContain('Later')
    expect(await names({ label: 'fault', whoseMove: 'no one' })).toContain('Later')

    expect(await ask('finish_cycle', { leftovers: 'no-cycle' })).toBe('Cycle 1 is finished.')
    expect((await call('finish_cycle', { leftovers: 'no-cycle' })).isError).toBe(true)
    await ask('delete_issue', { issue: 'APP-2' })
    expect(await read(issues)).toHaveLength(1)
    await ask('delete_project', { project: 'Door locks' })
    expect((await call('read_project', { project: 'Door locks' })).isError).toBe(true)
  })

  it('writes docs as Markdown and never overwrites newer work', async () => {
    const { ask, call, cookie, read } = await startPlanning()
    await ask('create_issue', { title: 'Inside', project: 'Locks' })
    await ask('create_issue', { title: 'Outside' })
    const text = '# Plan\n\nSome **bold** text\n\n- [ ] Order parts\n- [x] Measure\n\n[[APP-1]]'
    const { doc, version } = await ask('create_doc', { project: 'Locks', title: 'Plan', text })
    expect(await ask('read_doc', { doc })).toMatchObject({ text, version })
    const saved = await read(`/documents/${doc}`)
    expect(saved.content.content.at(-1).type).toBe('issueBlock')
    expect(saved.content.content.at(-1).attrs.issueId).toMatch(/^[0-9a-f-]{36}$/)

    const added = await ask('update_doc', { doc, version, addToEnd: 'The end' })
    expect((await ask('read_doc', { doc })).text).toBe(`${text}\n\nThe end`)
    const refusals = await Promise.all([
      call('update_doc', { doc, version, text: 'Old' }),
      call('update_doc', { doc, version: added.version, text: '[[APP-2]]' }),
      call('update_doc', { doc, version: added.version, text: '| a |\n|---|\n| b |' }),
      call('create_doc', { project: 'Nope', title: 'Lost', text }),
    ])
    expect(refusals.map(({ isError }) => isError)).toEqual([true, true, true, true])
    const risky = { doc, version: added.version, text: '[x](javascript:alert(1))' }
    await ask('update_doc', risky)
    expect(JSON.stringify(await read(`/documents/${doc}`))).not.toContain('javascript')

    await ask('delete_doc', { doc })
    const restored = await app.send(`/api/documents/${doc}/restore`, {}, cookie)
    expect(restored.status).toBe(200)
  })

  it('keeps docs and pictures inside their own workspace', async () => {
    const mine = await startPlanning()
    const theirs = await startPlanning()
    const input = { project: 'Locks', title: 'Secret', text: 'Walrus' }
    const { doc, version } = await theirs.ask('create_doc', input)
    const picture = '![Plan](/api/images/8a2dc49e-0fbc-412d-8bf3-bf8cc1c029ad)'
    const attempts = await Promise.all([
      mine.call('read_doc', { doc }),
      mine.call('update_doc', { doc, version, text: 'Mine now' }),
      mine.call('delete_doc', { doc }),
      mine.call('create_doc', { ...input, text: picture }),
    ])
    expect(attempts.map(({ isError }) => isError)).toEqual([true, true, true, true])
    expect(await mine.ask('search', { words: 'walrus' })).toBe('Nothing matches.')
  })
})
