import { findToday, moveDays } from '@tracker/contract'
import { eq, issue, notificationChoice } from '@tracker/database'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { remindPeople } from '../../src/notification/due/remind-people.ts'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp({ canEmail: true })
})
afterAll(() => app.stop())

const timeZone = 'America/Chicago'
const tomorrow = moveDays(findToday(timeZone), 1)
const morning = new Date(`${tomorrow}T15:30:00Z`)
const night = new Date(`${tomorrow}T09:00:00Z`)

async function startDue() {
  const work = await startTeam(app)
  const theo = await work.addPerson('Theo')
  const choose = (choice: object) => work.send('/notifications', choice, 'PATCH', theo.cookie)
  await choose({ timeZone })
  const addIssue = async (title: string, days: number, more = {}) => {
    const dueOn = moveDays(tomorrow, days)
    const created = await work.createIssue({ title, holderId: theo.id, dueOn, ...more })
    const heldSince = new Date('2026-01-01')
    await app.database.update(issue).set({ heldSince }).where(eq(issue.id, created.id))
    return created
  }
  const readEmail = () => app.emails.get(theo.email) ?? ''
  return { ...work, theo, choose, addIssue, readEmail }
}

it('sends one message in the morning about what is due', async () => {
  const { addIssue, readEmail, createIssue, theo } = await startDue()
  await addIssue('Late one', -1)
  await addIssue('For today', 0)
  await addIssue('For tomorrow', 1)
  await addIssue('Next week', 7)
  await addIssue('Long ago', -5)
  await addIssue('Finished', 0, { status: 'done' })
  const blocker = await createIssue({ title: 'First this' })
  await addIssue('Waiting', 0, { waitsOnIds: [blocker.id] })
  await createIssue({ title: 'Someone else', dueOn: tomorrow })

  await remindPeople(app.services, night)
  expect(readEmail()).not.toContain('due')

  await remindPeople(app.services, morning)
  expect(readEmail()).toContain('3 of your issues are due')
  expect(readEmail()).toContain(
    'Late one, due yesterday\nFor today, due today\nFor tomorrow, due tomorrow',
  )
  expect(readEmail()).not.toContain('Waiting')

  app.emails.delete(theo.email)
  await remindPeople(app.services, morning)
  expect(readEmail()).toBe('')
})

it('names a single issue and leaves out one that was just passed', async () => {
  const { addIssue, readEmail, theo } = await startDue()
  const { id } = await addIssue('Just passed', 0)
  const heldSince = new Date(morning.getTime() - 60_000)
  await app.database.update(issue).set({ heldSince }).where(eq(issue.id, id))
  const { number } = await addIssue('Refund', 1)
  await remindPeople(app.services, morning)
  expect(readEmail()).toContain(`APP-${number} is due tomorrow`)
  expect(readEmail()).toContain(`/APP/${number}`)
  expect(app.emails.has(theo.email)).toBe(true)
})

it('stays quiet when reminders are off, and on the day they start', async () => {
  const { addIssue, readEmail, choose, theo } = await startDue()
  await addIssue('Refund', 0)
  await choose({ forDueDates: false })
  await remindPeople(app.services, morning)
  await choose({ forDueDates: true })
  await remindPeople(app.services, morning)
  expect(readEmail()).not.toContain('due')

  const mine = eq(notificationChoice.userId, theo.id)
  const [saved] = await app.database.select().from(notificationChoice).where(mine)
  expect(saved).toMatchObject({ timeZone, remindedOn: tomorrow, forDueDates: true, byEmail: true })
  expect((await choose({ timeZone: 'Moon/Base' })).status).toBe(400)
  expect((await choose({})).status).toBe(400)
})
