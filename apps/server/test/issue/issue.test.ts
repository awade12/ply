import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

describe('issues', () => {
  it('numbers issues in order, even when they are created together', async () => {
    const { cookie } = await app.signIn('Sana')
    const { team } = await app.createWorkspace(cookie)
    const path = `/api/teams/${team.id}/issues`

    const titles = Array.from({ length: 8 }, (_, index) => `Issue ${index}`)
    const responses = await Promise.all(titles.map((title) => app.send(path, { title }, cookie)))
    expect(responses.map(({ status }) => status)).toEqual(titles.map(() => 201))

    const issues: { number: number }[] = await (await app.send(path, undefined, cookie)).json()
    expect(issues.map(({ number }) => number)).toEqual([8, 7, 6, 5, 4, 3, 2, 1])
  })

  it('passes an issue and starts the clock for the new holder', async () => {
    const { cookie } = await app.signIn('Sana')
    const { team } = await app.createWorkspace(cookie)
    const [workspace] = await (await app.send('/api/workspaces', undefined, cookie)).json()
    const holderId = workspace.people[0].id

    const created = await app.send(`/api/teams/${team.id}/issues`, { title: 'Refund' }, cookie)
    const { id, heldSince } = await created.json()
    expect(heldSince).toBeNull()

    const body = { holderId, nextStep: 'Check the amount' }
    const passed = await (await app.send(`/api/issues/${id}/pass`, body, cookie)).json()
    expect(passed).toMatchObject(body)
    expect(passed.heldSince).not.toBeNull()
  })

  it('refuses to pass an issue to someone outside the workspace', async () => {
    const { cookie } = await app.signIn('Sana')
    const { team } = await app.createWorkspace(cookie)
    const body = { title: 'Refund', holderId: 'someone-else' }
    const response = await app.send(`/api/teams/${team.id}/issues`, body, cookie)
    expect(response.status).toBe(422)
  })
})
