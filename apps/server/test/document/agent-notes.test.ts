import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connect, startWork } from '../agent/connect-agent.ts'
import { connectApp } from '../agent/connect-app.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startNotes() {
  const work = await startWork(app)
  const { token } = await connectApp(app, work.cookie, work.organizationId)
  const { call } = await connect(app, token)
  const ask = async (name: string, input: Record<string, unknown> = {}) => {
    const { text, isError } = await call(name, input)
    if (isError) throw new Error(text)
    return text.startsWith('{') ? JSON.parse(text) : text
  }
  const add = async (title: string, inside?: string): Promise<string> =>
    (await ask('create_doc', { title, text: 'Hi', inside })).doc
  const listTitles = async (inside?: string) =>
    (await ask('list_notes')).notes
      .filter((note: { inside?: string }) => note.inside === inside)
      .map(({ title }: { title: string }) => title)
  return { ...work, call, ask, add, listTitles }
}

describe('connected apps in Notes', () => {
  it('puts pages in order', async () => {
    const { ask, call, add, listTitles } = await startNotes()
    const launch = await add('Launch')
    const press = await add('Press', launch)
    const prices = await add('Prices', launch)
    const ideas = await add('Ideas')

    await ask('arrange_doc', { doc: prices, before: press })
    expect(await listTitles(launch)).toEqual(['Prices', 'Press'])
    await ask('arrange_doc', { doc: prices, before: null })
    expect(await listTitles(launch)).toEqual(['Press', 'Prices'])
    await ask('arrange_doc', { doc: ideas, inside: launch, before: prices })
    expect(await listTitles(launch)).toEqual(['Press', 'Ideas', 'Prices'])
    expect((await call('arrange_doc', { doc: launch, before: press })).isError).toBe(true)
  })

  it('turns a cover off and on without touching the icon', async () => {
    const { ask, add } = await startNotes()
    const doc = await add('Launch')
    const { icon, hasCover } = await ask('read_doc', { doc })
    expect(hasCover).toBe(true)
    await ask('arrange_doc', { doc, hasCover: false })
    expect(await ask('read_doc', { doc })).toMatchObject({ icon, hasCover: false })
    await ask('arrange_doc', { doc, hasCover: true })
    expect(await ask('read_doc', { doc })).toMatchObject({ icon, hasCover: true })
  })

  it('brings back a deleted note with the pages inside it', async () => {
    const { ask, call, add, listTitles } = await startNotes()
    const launch = await add('Launch')
    await add('Prices', launch)
    await ask('delete_doc', { doc: launch })
    expect(await listTitles()).toEqual([])
    const { deleted } = await ask('list_deleted_docs')
    expect(deleted).toMatchObject([{ doc: launch, title: 'Launch', deletedBy: 'Sana' }])
    await ask('restore_doc', { doc: launch })
    expect(await listTitles(launch)).toEqual(['Prices'])
    expect((await call('restore_doc', { doc: launch })).isError).toBe(true)
  })

  it('never restores a note from another workspace of the same person', async () => {
    const { call, cookie } = await startNotes()
    const other = await app.createWorkspace(cookie)
    const base = `/api/workspaces/${other.organizationId}`
    const { id } = await (await app.send(`${base}/documents`, { title: 'Private' }, cookie)).json()
    await app.send(`/api/documents/${id}`, undefined, cookie, 'DELETE')

    expect((await call('list_deleted_docs')).text).not.toContain('Private')
    expect((await call('restore_doc', { doc: id })).isError).toBe(true)
    const left = await (await app.send(`${base}/deleted-documents`, undefined, cookie)).json()
    expect(left).toHaveLength(1)
  })
})
