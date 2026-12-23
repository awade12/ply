import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

type Page = { id: string; title: string; parentId: string | null; position: number; icon: string }

async function startPages() {
  const { cookie } = await app.signIn('Sana')
  const { organizationId } = await app.createWorkspace(cookie)
  const base = `/api/workspaces/${organizationId}`
  const read = async (path: string) => (await app.send(path, undefined, cookie)).json()
  const post = async (path: string, body: unknown) => (await app.send(path, body, cookie)).json()
  const add = async (title: string, parentId?: string): Promise<string> =>
    (await post(`${base}/documents`, { title, parentId })).id
  const change = (id: string, input: unknown) =>
    app.send(`/api/documents/${id}`, input, cookie, 'PATCH')
  const remove = (id: string) => app.send(`/api/documents/${id}`, undefined, cookie, 'DELETE')
  const restore = (id: string) => app.send(`/api/documents/${id}/restore`, {}, cookie)
  const list = async (): Promise<Page[]> => read(`${base}/documents`)
  const listIn = async (parentId: string | null) =>
    (await list())
      .filter((page) => page.parentId === parentId)
      .toSorted((one, other) => one.position - other.position)
      .map(({ title }) => title)
  const listDeleted = async () =>
    (await read(`${base}/deleted-documents`)).map(({ title }: Page) => title)
  return { cookie, base, read, post, add, change, remove, restore, list, listIn, listDeleted }
}

describe('pages inside pages', () => {
  it('nests, orders and moves pages', async () => {
    const { add, change, listIn } = await startPages()
    const launch = await add('Launch')
    const prices = await add('Prices', launch)
    const press = await add('Press', launch)
    const ideas = await add('Ideas')
    expect(await listIn(null)).toEqual(['Launch', 'Ideas'])
    expect(await listIn(launch)).toEqual(['Prices', 'Press'])

    await change(press, { beforeId: prices })
    expect(await listIn(launch)).toEqual(['Press', 'Prices'])
    await change(ideas, { parentId: launch, beforeId: prices })
    expect(await listIn(launch)).toEqual(['Press', 'Ideas', 'Prices'])
    await change(press, { parentId: null })
    expect(await listIn(null)).toEqual(['Launch', 'Press'])
  })

  it('never puts a page inside itself, a project doc or another workspace', async () => {
    const mine = await startPages()
    const theirs = await startPages()
    const top = await mine.add('Top')
    const middle = await mine.add('Middle', top)
    const bottom = await mine.add('Bottom', middle)
    expect((await mine.change(top, { parentId: bottom })).status).toBe(422)
    expect((await mine.change(top, { parentId: top })).status).toBe(422)
    expect((await mine.change(top, { parentId: await theirs.add('Secret') })).status).toBe(404)

    const project = await mine.post(`${mine.base}/projects`, { name: 'Pay and ride' })
    const doc = await mine.post(`/api/projects/${project.id}/documents`, { title: 'Plan' })
    expect((await mine.change(top, { parentId: doc.id })).status).toBe(404)
    expect((await mine.change(doc.id, { parentId: top })).status).toBe(422)
    expect(await mine.listIn(null)).toEqual(['Top'])
  })

  it('survives two moves that would put pages inside each other', async () => {
    const { add, change, list } = await startPages()
    const [one, other] = [await add('One'), await add('Other')]
    const moves = await Promise.all([
      change(one, { parentId: other }),
      change(other, { parentId: one }),
    ])
    expect(moves.map(({ status }) => status).toSorted()).toEqual([200, 422])
    expect((await list()).filter(({ parentId }) => parentId === null)).toHaveLength(1)
  })

  it('deletes and restores a page with the pages inside it', async () => {
    const { add, remove, restore, listIn, listDeleted } = await startPages()
    const launch = await add('Launch')
    const press = await add('Press', launch)
    const papers = await add('Papers', press)
    await add('Prices', launch)
    await add('Ideas')

    await remove(papers)
    await remove(launch)
    expect(await listIn(null)).toEqual(['Ideas'])
    expect((await listDeleted()).toSorted()).toEqual(['Launch', 'Papers'])

    await restore(papers)
    expect(await listIn(null)).toEqual(['Ideas', 'Papers'])
    await restore(launch)
    expect(await listIn(null)).toEqual(['Launch', 'Ideas', 'Papers'])
    expect(await listIn(launch)).toEqual(['Press', 'Prices'])
  })

  it('brings the pages inside along to a project', async () => {
    const { base, add, change, list, post, read } = await startPages()
    const launch = await add('Launch')
    await add('Press', await add('Partners', launch))
    const { id: projectId } = await post(`${base}/projects`, { name: 'Pay and ride' })
    await change(launch, { projectId })
    expect(await list()).toEqual([])
    const docs: Page[] = await read(`/api/projects/${projectId}/documents`)
    expect(docs.map(({ title }) => title).toSorted()).toEqual(['Launch', 'Partners', 'Press'])
    expect(docs.every(({ parentId }) => parentId === null)).toBe(true)
  })
})

describe('icons and covers', () => {
  it('gives new notes different icons, and lets people change them', async () => {
    const { add, change, list } = await startPages()
    const first = await add('One')
    await add('Two')
    expect(new Set((await list()).map(({ icon }) => icon)).size).toBe(2)
    await change(first, { icon: 'rocket', hasCover: false })
    expect(await list()).toContainEqual(
      expect.objectContaining({ id: first, icon: 'rocket', hasCover: false }),
    )
    expect((await change(first, { icon: 'dragon' })).status).toBe(400)
  })

  it('only takes a cover that belongs to the note', async () => {
    const { cookie, add, change } = await startPages()
    const [one, other] = [await add('One'), await add('Two')]
    const bytes = new Uint8Array([137, 80, 78, 71])
    const sent = await app.sendBytes(`/api/documents/${one}/images`, 'image/png', bytes, cookie)
    const { id: coverImageId } = await sent.json()
    expect((await change(one, { coverImageId })).status).toBe(200)
    expect((await change(other, { coverImageId })).status).toBe(404)
  })

  it('keeps favorites for one person', async () => {
    const { cookie, base, add, read } = await startPages()
    const id = await add('One')
    await app.send(`${base}/sidebar`, { order: [], hidden: [], favorites: [id] }, cookie, 'PUT')
    expect(await read('/api/workspaces')).toMatchObject([{ sidebar: { favorites: [id] } }])
  })
})
