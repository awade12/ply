// The graphs stay put while you look around in recent weeks, and only move for older ones.
import { addDays, describeToday, formatDay, readDay } from '@tracker/client'
import { findMonday, moveWeeks, recapWeeks } from '@tracker/contract'

export const readThisWeek = () => findMonday(describeToday())
export const readLastWeek = () => moveWeeks(readThisWeek(), -1)

export function readWeek(day?: string) {
  if (!day) return readLastWeek()
  const week = findMonday(day)
  if (week > readThisWeek()) return readThisWeek()
  return week
}

export function chooseLastShown(week: string) {
  const lastWeek = readLastWeek()
  if (week > lastWeek) return week
  return moveWeeks(week, recapWeeks) > lastWeek ? lastWeek : week
}

export const nameWeek = (week: string) => formatDay(readDay(week))

const weekFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

export const describeWeek = (week: string) =>
  weekFormat.formatRange(readDay(week), readDay(addDays(week, 6)))
