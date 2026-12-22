// Weeks start on Monday and are named by that day. The graphs show the weeks up to `until`, oldest first.
import { z } from 'zod'
import { moveDays } from '../time/repeat.ts'
import { timeZoneName } from '../time/time-zone.ts'

export const recapWeeks = 10
export const longestSummary = 600

export const moveWeeks = (day: string, weeks: number) => moveDays(day, weeks * 7)

export const findMonday = (day: string) => moveDays(day, -((new Date(day).getUTCDay() + 6) % 7))

const monday = z.iso.date().refine((day) => findMonday(day) === day, 'Weeks start on Monday')

export const recapInput = z
  .object({
    week: monday,
    until: monday,
    timeZone: timeZoneName,
  })
  .refine(
    ({ week, until }) => week <= until && moveWeeks(week, recapWeeks) > until,
    'The week is not in the graphs',
  )

export type RecapInput = z.infer<typeof recapInput>
