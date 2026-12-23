import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connect } from '../../agent/connect-agent.ts'
import { connectApp } from '../../agent/connect-app.ts'
import { startTeam } from '../../change/start-team.ts'
import { startTestApp, type TestApp } from '../../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

type Thing = { id: string; kind: string; text?: string; x: number; y: number } & Record<
  string,
  unknown
>

async function startBoards() {
  const work = await startTeam(app)
  const { token } = await connectApp(app, work.cookie, work.organizationId)
  const { call } = await connect(app, token)
  const ask = async (name: string, input: Record<string, unknown>) => {
    const { text, isError } = await call(name, input)
    if (isError) throw new Error(text)
    return JSON.parse(text)
  }
  const read = async (doc: string) => {
    const board = await ask('read_doc', { doc })
    const find = (text: string): Thing => board.things.find((one: Thing) => one.text === text)
    return { ...board, find }
  }
  return { ...work, call, ask, read }
}

const steps = [
  { kind: 'box', name: 'one', text: 'Walk up' },
  { kind: 'diamond', name: 'two', text: 'Is the bike free?' },
  { kind: 'circle', name: 'three', text: 'Ride' },
  { kind: 'arrow', from: 'one', to: 'two' },
  { kind: 'arrow', from: 'two', to: 'three', text: 'Yes' },
  { kind: 'arrow', from: 'three', to: 'one', text: 'Again' },
  { kind: 'arrow', from: 'three', to: 'two', text: 'Back' },
]

describe('connected apps on boards', () => {
  it('draw connected things from left to right', async () => {
    const { ask, read } = await startBoards()
    const { doc, version } = await ask('create_board', { title: 'How a ride works', add: steps })
    const { find, ...board } = await read(doc)
    expect(board).toMatchObject({ version, isBoard: true })
    const walk = find('Walk up')
    const free = find('Is the bike free?')
    const ride = find('Ride')
    expect(walk.x).toBeLessThan(free.x)
    expect(free.x).toBeLessThan(ride.x)
    expect(find('Yes')).toMatchObject({ kind: 'arrow', from: free.id, to: ride.id })
    expect(Math.abs(find('Yes').y - find('Back').y)).toBeGreaterThan(30)
  })

  it('change, move and remove things, and say what sits together', async () => {
    const { ask, read, call } = await startBoards()
    const { doc } = await ask('create_board', { title: 'Ideas', add: steps })
    const before = await read(doc)
    const walk = before.find('Walk up')
    const drawn = await ask('draw_on_board', {
      doc,
      version: before.version,
      change: [{ id: walk.id, text: 'Scan', color: 'aqua', x: 0, y: 900 }],
      remove: [before.find('Ride').id],
      add: [
        { kind: 'note', text: 'Too slow', x: 3000, y: 0 },
        { kind: 'note', text: 'Too loud', x: 3200, y: 0 },
        {
          kind: 'arrow',
          from: walk.id,
          to: before.find('Is the bike free?').id,
          text: 'Once more',
        },
      ],
    })
    const after = await read(doc)
    expect(after.version).toBe(drawn.version)
    expect(after.find('Scan')).toMatchObject({ id: walk.id, color: 'aqua', y: 900 })
    expect(after.find('Ride')).toBeUndefined()
    expect(after.find('Yes')).toBeUndefined()
    expect(after.find('Once more').y).toBeLessThan(900)
    const [slow, loud] = [after.find('Too slow'), after.find('Too loud')]
    expect(after.together).toEqual([[slow.id, loud.id]])

    const old = await call('draw_on_board', { doc, version: before.version, remove: [walk.id] })
    expect(old.isError).toBe(true)
    const lost = { doc, version: after.version, add: [{ kind: 'arrow', from: 'x', to: walk.id }] }
    expect((await call('draw_on_board', lost)).text).toContain('Nothing on this board')
  })

  it('wait for their turn, give it back, and keep what was there', async () => {
    const { ask, call, cookie, addPerson } = await startBoards()
    const { doc, version } = await ask('create_board', { title: 'Turns' })
    const path = `/api/documents/${doc}`
    const readJson = async (to: string) => (await app.send(to, undefined, cookie)).json()
    expect((await readJson(`${path}/turn`)).turn).toBeNull()

    const add = [{ kind: 'note', text: 'Hello' }]
    const drawn = await ask('draw_on_board', { doc, version, add })
    const next = { doc, version: drawn.version, add: [{ kind: 'text', text: 'More' }] }
    await ask('draw_on_board', next)
    expect((await readJson(`${path}/versions`)).length).toBeGreaterThanOrEqual(3)
    expect((await readJson(`${path}/turn`)).turn).toBeNull()

    const tomas = await addPerson('Tomas')
    await app.send(`${path}/turn/take`, {}, tomas.cookie)
    const refused = await call('draw_on_board', { doc, version: drawn.version + 1, add })
    expect(refused).toMatchObject({ isError: true, text: expect.stringContaining('turn') })
  })
})
