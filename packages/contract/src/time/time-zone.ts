import { z } from 'zod'

function isTimeZone(timeZone: string) {
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone }))
  } catch {
    return false
  }
}

export const timeZoneName = z.string().max(60).refine(isTimeZone, 'This time zone does not exist')

export const findToday = (timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date())
