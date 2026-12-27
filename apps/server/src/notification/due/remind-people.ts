// Everyone gets one message a day at most, in their own morning. The day is marked before anything is
// sent, so nobody hears twice. Someone who turned reminders off is marked too, so turning them back on
// in the afternoon doesn't send the morning's message.
import { findHour, findToday } from '@tracker/contract'
import { and, eq, isNotNull, isNull, lt, notificationChoice, or } from '@tracker/database'
import { type TellServices, tellPerson } from '../tell-person.ts'
import { describeDue } from './describe-due.ts'
import { loadDue } from './load-due.ts'

const firstHour = 8
const lastHour = 19

type Choice = typeof notificationChoice.$inferSelect

async function remindPerson(services: TellServices, choice: Choice, today: string, now: Date) {
  const { database, environment } = services
  const { userId, byEmail, forDueDates } = choice
  const isNew = or(isNull(notificationChoice.remindedOn), lt(notificationChoice.remindedOn, today))
  const claimed = await database
    .update(notificationChoice)
    .set({ remindedOn: today })
    .where(and(eq(notificationChoice.userId, userId), isNew))
    .returning({ userId: notificationChoice.userId })
  if (claimed.length === 0 || !forDueDates) return
  for (const [first, ...rest] of await loadDue(database, userId, today, now)) {
    if (!first) continue
    const message = describeDue([first, ...rest], environment.APP_URL, today)
    await tellPerson(services, { ...first, userId, byEmail }, message)
  }
}

export async function remindPeople(services: TellServices, now = new Date()) {
  const choices = await services.database
    .select()
    .from(notificationChoice)
    .where(isNotNull(notificationChoice.timeZone))
  for (const choice of choices) {
    const timeZone = choice.timeZone ?? 'UTC'
    const hour = findHour(timeZone, now)
    const today = findToday(timeZone, now)
    const isMorning = hour >= firstHour && hour <= lastHour
    if (!isMorning || (choice.remindedOn && choice.remindedOn >= today)) continue
    await remindPerson(services, choice, today, now).catch(console.error)
  }
}
