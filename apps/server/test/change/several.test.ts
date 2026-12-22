import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'
import { startTeam } from './start-team.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

it('moves, labels and passes several issues together', async () => {
  const { organizationId, send, createIssue, readIssue, addPerson } = await startTeam(app)
  const theo = await addPerson('Theo')
  const makeLabel = async (name: string) =>
    (await send(`/workspaces/${organizationId}/labels`, { name, color: 'pink' })).body.id
  const [bug, design] = [await makeLabel('Bug'), await makeLabel('Design')]
  const one = await createIssue({ title: 'One', labelIds: [bug] })
  const two = await createIssue({ title: 'Two', holderId: theo.id })
  const change = (input: unknown) =>
    send('/issues/change', { issueIds: [one.id, two.id], change: input })

  expect((await change({ status: 'in-review' })).status).toBe(200)
  expect((await change({ addLabelIds: [design], removeLabelIds: [bug] })).status).toBe(200)
  expect((await change({ holderId: theo.id })).status).toBe(200)

  for (const { number } of [one, two]) {
    const { issue } = await readIssue(number)
    expect(issue).toMatchObject({ status: 'in-review', holderId: theo.id, labelIds: [design] })
  }
  const kinds = async (number: number) =>
    (await readIssue(number)).events.map(({ kind }: { kind: string }) => kind)
  expect(await kinds(one.number)).toContain('issue-passed')
  expect(await kinds(two.number)).not.toContain('issue-passed')
})

it('changes nothing when one of the issues is out of reach', async () => {
  const mine = await startTeam(app)
  const theirs = await startTeam(app)
  const own = await mine.createIssue({ title: 'Mine' })
  const other = await theirs.createIssue({ title: 'Theirs' })

  const refused = await mine.send('/issues/change', {
    issueIds: [own.id, other.id],
    change: { status: 'done' },
  })
  expect(refused.status).toBe(404)
  expect((await mine.readIssue(own.number)).issue.status).toBe('todo')

  const mixed = await mine.send('/issues/change', {
    issueIds: [own.id],
    change: { holderId: null, status: 'done' },
  })
  expect(mixed.status).toBe(400)
})
