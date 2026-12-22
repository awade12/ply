import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connect, startWork } from '../agent/connect-agent.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const bytes = new Uint8Array([137, 80, 78, 71])

async function startIssue() {
  const { cookie } = await app.signIn('Sana')
  const { team } = await app.createWorkspace(cookie)
  const teamId: string = team.id
  const issues = `/api/teams/${teamId}/issues`
  const issue = await (await app.send(issues, { title: 'Broken lock' }, cookie)).json()
  const change = (input: object) => app.send(`/api/issues/${issue.id}`, input, cookie, 'PATCH')
  const readKinds = async () => {
    const path = `${issues}/${issue.number}`
    const { events } = await (await app.send(path, undefined, cookie)).json()
    return events.map(({ kind }: { kind: string }) => kind)
  }
  return { cookie, teamId, change, readKinds }
}

describe('writing in issues', () => {
  it('counts saves that follow each other as one edit', async () => {
    const { change, readKinds } = await startIssue()
    for (const description of ['One', 'One two', 'One two **three**']) await change({ description })
    expect(await readKinds()).toEqual(['issue-created', 'issue-edited'])
    await change({ title: 'Broken door lock' })
    await change({ description: 'Four' })
    expect(await readKinds()).toHaveLength(4)
  })

  it('keeps pictures inside the workspace of the team', async () => {
    const { cookie, teamId } = await startIssue()
    const path = `/api/teams/${teamId}/images`
    const { id } = await (await app.sendBytes(path, 'image/png', bytes, cookie)).json()
    const saved = await app.send(`/api/images/${id}`, undefined, cookie)
    expect(new Uint8Array(await saved.arrayBuffer())).toEqual(bytes)

    const outsider = await startIssue()
    expect((await app.send(`/api/images/${id}`, undefined, outsider.cookie)).status).toBe(404)
    expect((await app.sendBytes(path, 'image/png', bytes, outsider.cookie)).status).toBe(404)
  })
})

describe('apps looking at pictures', () => {
  it('shows pictures from the same workspace only', async () => {
    const work = await startWork(app)
    const { client } = await connect(app, work.agent.key)
    const path = `/api${work.issues.replace('issues', 'images')}`
    const { id } = await (await app.sendBytes(path, 'image/png', bytes, work.cookie)).json()
    const look = (image: string) => client.callTool({ name: 'read_image', arguments: { image } })
    expect(await look(id)).toMatchObject({
      content: [
        { type: 'image', mimeType: 'image/png', data: Buffer.from(bytes).toString('base64') },
      ],
    })

    const other = await startIssue()
    const theirs = `/api/teams/${other.teamId}/images`
    const hidden = await (await app.sendBytes(theirs, 'image/png', bytes, other.cookie)).json()
    expect(await look(hidden.id)).toMatchObject({ isError: true })
  })
})
