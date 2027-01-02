import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const id = randomUUID()

async function startTeam() {
  const { cookie } = await app.signIn('Sana')
  const { team } = await app.createWorkspace(cookie)
  const path = `/api/teams/${team.id}/issues`
  const countIssues = async () => (await (await app.send(path, undefined, cookie)).json()).length
  return { cookie, path, countIssues }
}

it('makes an issue once when it arrives twice, even at the same moment', async () => {
  const { cookie, path, countIssues } = await startTeam()
  const send = () => app.send(path, { id, title: 'Oil the chain' }, cookie)
  const answers = await Promise.all([send(), send()])
  expect(answers.map(({ status }) => status)).toEqual([201, 201])
  const issues = await Promise.all(answers.map((answer) => answer.json()))
  expect(issues).toMatchObject([
    { id, number: 1 },
    { id, number: 1 },
  ])
  expect(await countIssues()).toBe(1)

  const other = await startTeam()
  const taken = await app.send(other.path, { id, title: 'Mine' }, other.cookie)
  expect(taken.status).toBe(409)
  expect(await other.countIssues()).toBe(0)
})

it('adds a comment once when it arrives twice, also after it was edited', async () => {
  const { cookie, path } = await startTeam()
  const { id: issueId, number } = await (await app.send(path, { title: 'Brakes' }, cookie)).json()
  const send = (text: string, key?: string) =>
    app.send(`/api/issues/${issueId}/comments`, { text, key }, cookie)
  const listComments = async () => {
    const { events } = await (await app.send(`${path}/${number}`, undefined, cookie)).json()
    return events.filter(({ kind }: { kind: string }) => kind === 'commented')
  }

  await Promise.all([send('On it', id), send('On it', id)])
  const [comment, ...others] = await listComments()
  expect(others).toEqual([])
  await app.send(`/api/comments/${comment.id}`, { text: 'Done' }, cookie, 'PATCH')
  await send('On it', id)
  expect(await listComments()).toMatchObject([{ detail: { text: 'Done' } }])

  await send('Same words')
  await send('Same words')
  expect(await listComments()).toHaveLength(3)
})
