import { boardTurn, eq, sql } from '@tracker/database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTeam } from '../../change/start-team.ts'
import { startTestApp, type TestApp } from '../../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const note = (id: string, text: string) => ({ id, type: 'text', text, x: 0, y: 0 })
const draw = (version: number, ...elements: unknown[]) => ({
  title: 'How a ride works',
  content: { type: 'board', elements },
  version,
})

async function startBoard() {
  const { cookie, organizationId, addPerson } = await startTeam(app)
  const base = `/api/workspaces/${organizationId}`
  const send = async (path: string, body?: unknown, method?: string, as = cookie) => {
    const response = await app.send(path, body, as, method)
    return { status: response.status, body: await response.json().catch(() => null) }
  }
  const { body } = await send(`${base}/documents`, { isBoard: true })
  return { cookie, base, id: body.id as string, path: `/api/documents/${body.id}`, send, addPerson }
}

describe('boards', () => {
  it('are notes you draw on, with older versions and search', async () => {
    const { base, id, path, send } = await startBoard()
    expect((await send(`${base}/documents`)).body).toMatchObject([
      { id, isBoard: true, icon: 'shapes' },
    ])
    const first = await send(path, draw(1, note('a', 'Walk up')), 'PUT')
    expect(first).toEqual({ status: 200, body: { version: 2 } })
    expect((await send(path)).body.content.elements).toEqual([note('a', 'Walk up')])
    expect((await send(path, draw(1), 'PUT')).status).toBe(409)
    expect((await send(`${base}/search?words=walk`)).body.documents).toMatchObject([
      { id, line: 'Walk up' },
    ])
    expect((await send(`${path}/versions`)).body.length).toBeGreaterThan(0)
  })

  it('refuse websites, page text and projects', async () => {
    const { base, id, path, send } = await startBoard()
    const website = { id: 'w', type: 'embeddable', link: 'https://example.com' }
    expect((await send(path, draw(1, website), 'PUT')).status).toBe(400)
    const page = { title: '', content: { type: 'doc', content: [] }, version: 1 }
    expect((await send(path, page, 'PUT')).status).toBe(422)

    const project = (await send(`${base}/projects`, { name: 'Pay and ride' })).body.id
    expect((await send(path, { projectId: project }, 'PATCH')).status).toBe(422)
    const inProject = `/api/projects/${project}/documents`
    expect((await send(inProject, { isBoard: true })).status).toBe(422)
    const parent = (await send(`${base}/documents`, { title: 'Launch' })).body.id
    await send(path, { parentId: parent }, 'PATCH')
    const moved = await send(`/api/documents/${parent}`, { projectId: project }, 'PATCH')
    expect(moved.status).toBe(422)
    expect((await send(`${path}/turn/take`, {})).status).toBe(200)
    expect((await send(`/api/documents/${parent}/turn`)).status).toBe(422)
    expect((await send(`${base}/documents`)).body).toContainEqual(expect.objectContaining({ id }))
  })

  it('let one person draw at a time and pass the turn on', async () => {
    const { id, path, send, addPerson } = await startBoard()
    const tomas = await addPerson('Tomas')
    const asTomas = (to: string, body?: unknown, method?: string) =>
      send(to, body, method, tomas.cookie)

    expect((await send(`${path}/turn`)).body.turn).toBeNull()
    await send(path, draw(1), 'PUT')
    const { turn } = (await asTomas(`${path}/turn`)).body
    expect(turn).toMatchObject({ askerId: null })
    expect(turn.secondsLeft).toBeGreaterThan(50)
    expect((await asTomas(path, draw(2), 'PUT')).status).toBe(423)
    expect((await asTomas(`${path}/turn/take`, {})).status).toBe(423)

    const asked = (await asTomas(`${path}/turn/ask`, {})).body.turn
    expect(asked.askerId).not.toBe(asked.holderId)
    await send(path, draw(2), 'PUT')
    expect((await send(`${path}/turn`)).body.turn.askerId).toBe(asked.askerId)
    const passed = (await send(`${path}/turn/pass`, {})).body.turn
    expect(passed).toMatchObject({ holderId: asked.askerId, askerId: null })
    expect((await send(path, draw(3), 'PUT')).status).toBe(423)
    expect((await asTomas(path, draw(3), 'PUT')).status).toBe(200)

    const { database } = app.services
    const past = sql`now() - interval '1 second'`
    await database.update(boardTurn).set({ endsAt: past }).where(eq(boardTurn.documentId, id))
    expect((await send(`${path}/turn`)).body.turn).toBeNull()
    expect((await send(path, draw(4), 'PUT')).status).toBe(200)
    expect((await send(`${path}/turn/pass`, {})).body.turn).toBeNull()

    const outsider = (await startBoard()).cookie
    expect((await send(`${path}/turn`, undefined, undefined, outsider)).status).toBe(404)
    expect((await send(`${path}/turn/ask`, {}, undefined, outsider)).status).toBe(404)
  })
})
