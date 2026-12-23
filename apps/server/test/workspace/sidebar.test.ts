import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

it('keeps a sidebar layout for one person', async () => {
  const { send, team, addPerson } = await startTeam(app)
  const theo = await addPerson('Theo')
  const outsider = await startTeam(app)
  const read = async (cookie?: string) =>
    (await send('/workspaces', undefined, undefined, cookie)).body[0]
  const { id, sidebar } = await read()
  expect(sidebar).toEqual({ order: [], hidden: [], favorites: [] })

  const path = `/workspaces/${id}/sidebar`
  const layout = { order: [team.id], hidden: [team.id], favorites: [] }
  expect((await send(path, layout, 'PUT')).status).toBe(200)
  expect((await read()).sidebar).toEqual(layout)
  expect((await read(theo.cookie)).sidebar).toEqual(sidebar)
  expect((await outsider.send(path, layout, 'PUT')).status).toBe(404)
  expect((await send(path, { order: 'all' }, 'PUT')).status).toBe(400)
})
