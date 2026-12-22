// Turns words like "next Friday", "in 3 days" or "Jan 8" into a day. Weeks start on Monday.
import { addDays, describeToday, readDay, writeDay } from '../../../shared/date/days.ts'

const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const months = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
]
const amounts = ['zero', 'one', 'two', 'three', 'four', 'five', 'six']
const shortestName = 3

const findName = (names: string[], word = '') =>
  word.length < shortestName ? -1 : names.findIndex((name) => name.startsWith(word))

export const weekdayOf = (day: string) => (readDay(day).getDay() + 6) % 7

function findWeekday(today: string, words: string) {
  const [, which, name] = words.match(/^(?:(this|next) )?([a-z]+)$/) ?? []
  const weekday = findName(weekdays, name)
  if (weekday < 0) return
  const current = weekdayOf(today)
  if (which === 'next') return addDays(today, 7 - current + weekday)
  return addDays(today, (weekday - current + 7) % 7)
}

function findDistance(today: string, words: string) {
  const [, amount = '', unit] = words.match(/^(?:in )?(\d{1,3}|[a-z]+) (day|week|month)s?$/) ?? []
  const isOne = amount === 'a' || amount === 'next'
  const count = isOne ? 1 : /^\d/.test(amount) ? Number(amount) : amounts.indexOf(amount)
  if (!unit || count < 0) return
  if (unit !== 'month') return addDays(today, unit === 'week' ? count * 7 : count)
  const date = readDay(today)
  const lastDay = new Date(date.getFullYear(), date.getMonth() + count + 1, 0).getDate()
  const day = Math.min(date.getDate(), lastDay)
  return writeDay(new Date(date.getFullYear(), date.getMonth() + count, day))
}

function writeRealDay(year: number, month: number, day: number) {
  const date = new Date(year, month, day)
  return date.getMonth() === month ? writeDay(date) : undefined
}

function findCalendarDay(today: string, words: string) {
  const [, year, month, date] = words.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/) ?? []
  if (year) return writeRealDay(Number(year), Number(month) - 1, Number(date))

  const dayFirst = words.match(/^(\d{1,2})(?:st|nd|rd|th)? ([a-z]+)(?: (\d{4}))?$/)
  const monthFirst = words.match(/^([a-z]+) (\d{1,2})(?:st|nd|rd|th)?(?: (\d{4}))?$/)
  const [name, day, chosenYear] = dayFirst
    ? [dayFirst[2], dayFirst[1], dayFirst[3]]
    : [monthFirst?.[1], monthFirst?.[2], monthFirst?.[3]]
  const monthIndex = findName(months, name)
  if (monthIndex < 0) return
  if (chosenYear) return writeRealDay(Number(chosenYear), monthIndex, Number(day))
  const thisYear = readDay(today).getFullYear()
  const soonest = writeRealDay(thisYear, monthIndex, Number(day))
  return soonest && soonest >= today ? soonest : writeRealDay(thisYear + 1, monthIndex, Number(day))
}

export function readDueWords(text: string) {
  const words = text.toLowerCase().replace(/[.,]/g, ' ').trim().replace(/\s+/g, ' ')
  const today = describeToday()
  if (words === 'today') return today
  if (words.length >= shortestName && 'tomorrow'.startsWith(words)) return addDays(today, 1)
  return findDistance(today, words) ?? findWeekday(today, words) ?? findCalendarDay(today, words)
}

export function findDueChoices(words: string) {
  const today = describeToday()
  const found = readDueWords(words)
  if (found) {
    const label = readDay(found).toLocaleDateString(undefined, { weekday: 'long' })
    return [{ label, day: found }]
  }
  if (words.trim()) return []
  return [
    { label: 'Tomorrow', day: addDays(today, 1) },
    { label: 'This Friday', day: readDueWords('friday') ?? today },
    { label: 'In two weeks', day: addDays(today, 14) },
  ]
}
