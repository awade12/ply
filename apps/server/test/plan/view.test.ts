import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

it('keeps a view for the person who saved it', async () => {
  const { send, team, addPerson } = await startTeam(app)
  const theo = await addPerson('Theo')
  const readViews = async (cookie?: string) =>
    (await send('/workspaces', undefined, undefined, cookie)).body[0].views

  const input = { name: ' Late bugs ', filters: { due: 'late', layout: 'board' } }
  const { status, body } = await send(`/teams/${team.id}/views`, input)
  expect(status).toBe(201)
  expect(await readViews()).toMatchObject([{ ...input, id: body.id, name: 'Late bugs' }])
  expect(await readViews(theo.cookie)).toEqual([])

  const path = `/views/${body.id}`
  await send(path, { name: 'Late' }, 'PATCH')
  await send(path, { filters: { due: 'soon' } }, 'PATCH')
  expect(await readViews()).toMatchObject([{ name: 'Late', filters: { due: 'soon' } }])

  const attempts = await Promise.all([
    send(path, { name: 'Mine' }, 'PATCH', theo.cookie),
    send(path, undefined, 'DELETE', theo.cookie),
  ])
  expect(attempts.map((attempt) => attempt.status)).toEqual([404, 404])

  await send(path, undefined, 'DELETE')
  expect(await readViews()).toEqual([])
})

it('refuses views in teams of other workspaces, and unknown layouts', async () => {
  const { team, send } = await startTeam(app)
  const outsider = await startTeam(app)
  const path = `/teams/${team.id}/views`
  expect((await outsider.send(path, { name: 'Late', filters: {} })).status).toBe(404)
  expect((await send(path, { name: 'Late', filters: { layout: 'pie' } })).status).toBe(400)
  expect((await send(path, { name: ' ', filters: {} })).status).toBe(400)
})
