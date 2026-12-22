import { mostDaysEarly, type Repeat, type RepeatRhythm } from '@tracker/contract'
import { formatDay, readDay } from '../../../shared/date/days.ts'

const rhythmLabels: Record<RepeatRhythm, string> = {
  weekday: 'Every weekday',
  week: 'Every week',
  'two-weeks': 'Every 2 weeks',
  month: 'Every month',
  quarter: 'Every 3 months',
  year: 'Every year',
}

const earlyLabels = new Map([
  [0, 'On the day'],
  [1, 'A day early'],
  [3, '3 days early'],
  [7, 'A week early'],
  [14, '2 weeks early'],
  [30, '30 days early'],
])

export const describeRhythm = (every: RepeatRhythm) => rhythmLabels[every]

export const describeEarly = (days: number) => earlyLabels.get(days) ?? `${days} days early`

export const listEarlyChoices = (every: RepeatRhythm) =>
  [...earlyLabels.keys()].filter((days) => days <= mostDaysEarly[every])

export const describeNext = ({ nextOn }: Pick<Repeat, 'nextOn'>) => formatDay(readDay(nextOn))
