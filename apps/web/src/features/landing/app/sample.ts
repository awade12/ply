// People's ids are their names in lowercase, which is also what gives each of them their color.
import type { IssuePriority, IssueStatus } from '@tracker/contract'

export type SamplePerson = { id: string; name: string; isAgent?: boolean }

export const people = {
  sana: { id: 'sana', name: 'Sana' },
  theo: { id: 'theo', name: 'Theo' },
  noor: { id: 'noor', name: 'Noor' },
  imogen: { id: 'imogen', name: 'Imogen' },
  claude: { id: 'claude', name: 'Claude', isAgent: true },
} satisfies Record<string, SamplePerson>

type Tag = { name: string; color: string }

export const rideProject: Tag = { name: 'Pay and ride', color: 'bg-tag-teal' }
export const mapProject: Tag = { name: 'Dock map', color: 'bg-tag-blue' }

const bug: Tag = { name: 'Bug', color: 'bg-tag-coral' }
const payments: Tag = { name: 'Payments', color: 'bg-tag-teal' }
const maps: Tag = { name: 'Maps', color: 'bg-tag-blue' }
const design: Tag = { name: 'Design', color: 'bg-tag-violet' }

export type SampleIssue = {
  key: string
  title: string
  status: IssueStatus
  priority: IssuePriority
  holder?: SamplePerson
  move: string
  mood?: 'yours' | 'stuck' | 'later'
  due?: string
  isLate?: boolean
  note?: string
  project?: Tag
  labels: Tag[]
}

export const draggedIssue: SampleIssue = {
  key: 'APP-27',
  title: 'Stop the app asking for the same payment twice',
  status: 'in-progress',
  priority: 'urgent',
  holder: people.claude,
  move: 'Claude, today',
  due: 'Today',
  project: rideProject,
  labels: [bug, payments],
}

export const issues: SampleIssue[] = [
  {
    key: 'APP-21',
    title: 'Riders charged twice after a dropped connection',
    status: 'todo',
    priority: 'urgent',
    holder: people.sana,
    move: 'Your move, 1 day',
    mood: 'yours',
    due: 'Today',
    project: rideProject,
    labels: [bug, payments],
  },
  {
    key: 'APP-22',
    title: 'Save more than one card',
    status: 'todo',
    priority: 'medium',
    holder: people.theo,
    move: 'Theo, not yet',
    mood: 'later',
    note: 'after APP-24',
    project: rideProject,
    labels: [payments],
  },
  {
    key: 'APP-23',
    title: 'Warn when a dock is almost full',
    status: 'todo',
    priority: 'high',
    holder: people.noor,
    move: 'Noor, today',
    due: 'Jan 6',
    project: mapProject,
    labels: [maps],
  },
  {
    key: 'APP-28',
    title: 'Let riders report a broken bike',
    status: 'todo',
    priority: 'low',
    move: 'No one yet',
    mood: 'later',
    labels: [design],
  },
  {
    key: 'APP-24',
    title: 'Hold a deposit before the ride starts',
    status: 'in-progress',
    priority: 'high',
    holder: people.sana,
    move: 'Your move, 2 days',
    mood: 'yours',
    due: 'Dec 30',
    note: '1 of 3 done',
    project: rideProject,
    labels: [payments],
  },
  draggedIssue,
  {
    key: 'APP-25',
    title: 'Map pin lands one street away from the dock',
    status: 'in-progress',
    priority: 'medium',
    holder: people.theo,
    move: 'Theo, 3 days',
    due: 'Dec 19',
    isLate: true,
    project: mapProject,
    labels: [bug, maps],
  },
  {
    key: 'APP-29',
    title: 'Translate the unlock screen',
    status: 'in-progress',
    priority: 'low',
    holder: people.imogen,
    move: 'Imogen, 1 day',
    labels: [design],
  },
  {
    key: 'APP-26',
    title: 'Show the full cost on the unlock screen',
    status: 'in-review',
    priority: 'medium',
    holder: people.sana,
    move: 'Your move, today',
    mood: 'yours',
    due: 'Tomorrow',
    project: rideProject,
    labels: [design],
  },
  {
    key: 'APP-20',
    title: 'Refund the deposit when a ride ends early',
    status: 'in-review',
    priority: 'high',
    holder: people.imogen,
    move: 'Imogen, 7 days',
    mood: 'stuck',
    project: rideProject,
    labels: [payments],
  },
  {
    key: 'APP-19',
    title: 'Keep the map in place after a refresh',
    status: 'in-review',
    priority: 'low',
    holder: people.noor,
    move: 'Noor, 1 day',
    project: mapProject,
    labels: [maps],
  },
]

export const moodColors = {
  yours: 'text-accent',
  stuck: 'text-stuck',
  later: 'text-ink-muted',
}
