import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startTeam() {
  const { cookie } = await app.signIn('Sana')
  const { organizationId, team } = await app.createWorkspace(cookie)
  const path = `/api/teams/${team.id}/issues`
  const read = async (place: string) => (await app.send(place, undefined, cookie)).json()
  const create = (input: object) => app.send(path, input, cookie)
  const makeLabel = async (name: string, color = 'coral') =>
    (await app.send(`/api/workspaces/${organizationId}/labels`, { name, color }, cookie)).json()
  return { cookie, organizationId, path, read, create, makeLabel }
}

it('adds, swaps and clears labels', async () => {
  const { cookie, path, read, create, makeLabel } = await startTeam()
  const bug = await makeLabel('Bug')
  const safety = await makeLabel('Safety', 'teal')
  expect((await makeLabel('bug', 'pink')).id).toBe(bug.id)
  const [{ labels }] = await read('/api/workspaces')
  expect(labels.map(({ name }: { name: string }) => name)).toEqual(['Bug', 'Safety'])

  const { id, number } = await (await create({ title: 'Refund', labelIds: [bug.id] })).json()
  expect(await read(path)).toMatchObject([{ labelIds: [bug.id] }])

  const change = (labelIds: string[]) =>
    app.send(`/api/issues/${id}`, { labelIds }, cookie, 'PATCH')
  await change([safety.id])
  await change([safety.id])
  await change([])
  const { issue, events } = await read(`${path}/${number}`)
  expect(issue.labelIds).toEqual([])
  expect(events.slice(1)).toMatchObject(
    Array.from({ length: 2 }, () => ({ kind: 'issue-edited', detail: { fields: ['labels'] } })),
  )
})

it('refuses labels and parents from another workspace', async () => {
  const outside = await startTeam()
  const label = await outside.makeLabel('Bug')
  const parent = await (await outside.create({ title: 'Theirs' })).json()
  const { cookie, create, path, read } = await startTeam()

  expect((await create({ title: 'Mine', labelIds: [label.id] })).status).toBe(422)
  expect((await create({ title: 'Mine', parentId: parent.id })).status).toBe(422)
  expect(await read(path)).toEqual([])
  const place = `/api/workspaces/${outside.organizationId}/labels`
  expect((await app.send(place, { name: 'Mine', color: 'pink' }, cookie)).status).toBe(404)
})

it('sets and removes a due date', async () => {
  const { cookie, path, read, create } = await startTeam()
  const { id } = await (await create({ title: 'Refund', dueOn: '2027-01-08' })).json()
  expect(await read(path)).toMatchObject([{ dueOn: '2027-01-08' }])
  await app.send(`/api/issues/${id}`, { dueOn: null }, cookie, 'PATCH')
  expect(await read(path)).toMatchObject([{ dueOn: null }])
  const wrong = await app.send(`/api/issues/${id}`, { dueOn: 'friday' }, cookie, 'PATCH')
  expect(wrong.status).toBe(400)
})

it('keeps sub-issues one level deep and counts the finished ones', async () => {
  const { path, read, create } = await startTeam()
  const parent = await (await create({ title: 'Deposit' })).json()
  const child = await (await create({ title: 'Refund', parentId: parent.id })).json()
  await create({ title: 'Receipt', parentId: parent.id, status: 'done' })
  expect((await create({ title: 'Too deep', parentId: child.id })).status).toBe(422)

  const whole = await read(`${path}/${parent.number}`)
  expect(whole.issue.subIssueCounts).toEqual({ issueCount: 2, activeCount: 0, doneCount: 1 })
  expect(whole.subIssues.map(({ title }: { title: string }) => title)).toEqual([
    'Refund',
    'Receipt',
  ])
  const part = await read(`${path}/${child.number}`)
  expect(part).toMatchObject({ parent: { title: 'Deposit' }, issue: { parentTitle: 'Deposit' } })
})

it('renames and deletes labels, but only for members', async () => {
  const { cookie, path, read, create, makeLabel } = await startTeam()
  const bug = await makeLabel('Bug')
  await makeLabel('Safety')
  await create({ title: 'Refund', labelIds: [bug.id] })
  const place = `/api/labels/${bug.id}`
  const outsider = await app.signIn('Theo')
  expect((await app.send(place, { name: 'Mine' }, outsider.cookie, 'PATCH')).status).toBe(404)
  expect((await app.send(place, undefined, outsider.cookie, 'DELETE')).status).toBe(404)

  expect((await app.send(place, { name: 'safety' }, cookie, 'PATCH')).status).toBe(409)
  const renamed = await app.send(place, { name: 'BUG', color: 'violet' }, cookie, 'PATCH')
  expect(await renamed.json()).toMatchObject({ name: 'BUG', color: 'violet' })

  await app.send(place, undefined, cookie, 'DELETE')
  expect(await read(path)).toMatchObject([{ title: 'Refund', labelIds: [] }])
  const [{ labels }] = await read('/api/workspaces')
  expect(labels).toMatchObject([{ name: 'Safety' }])
})
