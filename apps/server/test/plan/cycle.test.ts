import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const firstCycle = { startsOn: '2026-12-21', weeks: 2 }

async function startTeam() {
  const { cookie } = await app.signIn('Sana')
  const { team } = await app.createWorkspace(cookie)
  const path = `/api/teams/${team.id}`
  const read = async (what: string) => (await app.send(`${path}/${what}`, undefined, cookie)).json()
  const start = () => app.send(`${path}/cycles`, firstCycle, cookie)
  const addIssue = (body: object) => app.send(`${path}/issues`, body, cookie)
  return { cookie, read, start, addIssue }
}

describe('cycles', () => {
  it('lets only one cycle run at a time, even when two people start one together', async () => {
    const team = await startTeam()
    const responses = await Promise.all([team.start(), team.start()])
    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409])
    expect(await team.read('cycles')).toMatchObject([{ number: 1, endsOn: '2027-01-03' }])
  })

  it('carries unfinished issues over and keeps the score', async () => {
    const team = await startTeam()
    const { id: cycleId } = await (await team.start()).json()
    await team.addIssue({ title: 'Finished', cycleId, status: 'done' })
    await team.addIssue({ title: 'Unfinished', cycleId })

    const body = { today: '2027-01-04', leftovers: 'next-cycle' }
    const finish = () => app.send(`/api/cycles/${cycleId}/finish`, body, team.cookie)
    const { next } = await (await finish()).json()
    expect(next).toMatchObject({ number: 2, startsOn: '2027-01-04', endsOn: '2027-01-17' })
    expect((await finish()).status).toBe(409)

    const [, finished] = await team.read('cycles')
    expect(finished).toMatchObject({ issueCount: 2, doneCount: 1 })
    expect(await team.read('issues')).toMatchObject([
      { title: 'Unfinished', cycleId: next.id },
      { title: 'Finished', cycleId },
    ])
    expect((await team.addIssue({ title: 'Too late', cycleId })).status).toBe(422)
  })
})
