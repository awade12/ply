// Days are counted from the first one, so an issue that repeats on the 31st comes back to the 31st after a short month.
import { z } from 'zod'
import { timeZoneName } from './time-zone.ts'

export const repeatRhythms = ['weekday', 'week', 'two-weeks', 'month', 'quarter', 'year'] as const

export type RepeatRhythm = (typeof repeatRhythms)[number]

export const mostDaysEarly: Record<RepeatRhythm, number> = {
  weekday: 0,
  week: 3,
  'two-weeks': 7,
  month: 14,
  quarter: 14,
  year: 30,
}

export const canAppearEarly = ({ every, daysEarly }: { every: RepeatRhythm; daysEarly: number }) =>
  daysEarly <= mostDaysEarly[every]

export const tooEarly = {
  path: ['daysEarly'],
  error: 'That is too early for something that comes back this often',
}

export const repeatInput = z
  .object({
    every: z.enum(repeatRhythms),
    nextOn: z.iso.date().describe('The day the next one is due, after today'),
    daysEarly: z.int().min(0).max(30).default(0).describe('How many days before that it appears'),
    holderId: z.string().min(1).nullable().default(null).describe('Whose move the next one is'),
    timeZone: timeZoneName.default('UTC').describe('The next one appears at 7 in the morning here'),
  })
  .refine(canAppearEarly, tooEarly)

export type Repeat = z.output<typeof repeatInput>

const dayMilliseconds = 86_400_000
const dayCounts = { week: 7, 'two-weeks': 14 }
const monthCounts = { month: 1, quarter: 3, year: 12 }

const readDate = (day: string) => new Date(`${day}T00:00:00Z`)
const writeDate = (date: Date) => date.toISOString().slice(0, 10)

export function moveDays(day: string, count: number) {
  return writeDate(new Date(readDate(day).getTime() + count * dayMilliseconds))
}

function moveMonths(day: string, count: number) {
  const date = readDate(day)
  const [year, month] = [date.getUTCFullYear(), date.getUTCMonth() + count]
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  return writeDate(new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay))))
}

function findNextWeekday(after: string): string {
  const next = moveDays(after, 1)
  const isWeekend = [0, 6].includes(readDate(next).getUTCDay())
  return isWeekend ? findNextWeekday(next) : next
}

export function findNextRepeat(every: RepeatRhythm, first: string, after: string) {
  if (after < first) return first
  if (every === 'weekday') return findNextWeekday(after)
  const [start, end] = [readDate(first), readDate(after)]
  if (every === 'week' || every === 'two-weeks') {
    const passed = (end.getTime() - start.getTime()) / dayMilliseconds
    return moveDays(first, (Math.floor(passed / dayCounts[every]) + 1) * dayCounts[every])
  }
  const passed =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + end.getUTCMonth() - start.getUTCMonth()
  const count = Math.floor(passed / monthCounts[every]) * monthCounts[every]
  const found = moveMonths(first, count)
  return found > after ? found : moveMonths(first, count + monthCounts[every])
}
