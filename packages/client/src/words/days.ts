// Plain days like "2026-12-21" have no time zone, so they are read and shown as local dates.
const dayMilliseconds = 86_400_000
const twoDigits = (value: number) => String(value).padStart(2, '0')

export const readDay = (day: string) => new Date(`${day}T00:00:00`)

export const writeDay = (date: Date) =>
  [date.getFullYear(), twoDigits(date.getMonth() + 1), twoDigits(date.getDate())].join('-')

export const describeToday = () => writeDay(new Date())

export function addDays(day: string, count: number) {
  const date = readDay(day)
  date.setDate(date.getDate() + count)
  return writeDay(date)
}

export const countDaysUntil = (day: string) =>
  Math.round((readDay(day).getTime() - readDay(describeToday()).getTime()) / dayMilliseconds)

export const formatDay = (date: Date) =>
  date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

export function describeMoment(moment: string) {
  const date = new Date(moment)
  if (date.toDateString() !== new Date().toDateString()) return formatDay(date)
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

export function describeExactMoment(moment: string) {
  const date = new Date(moment)
  const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  return date.toDateString() === new Date().toDateString()
    ? `Today, ${time}`
    : `${formatDay(date)}, ${time}`
}
