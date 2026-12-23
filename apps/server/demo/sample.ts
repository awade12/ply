import type { IssuePriority, IssueStatus, ProjectColor } from '@tracker/contract'

type SamplePerson = 'sana' | 'theo' | 'noor' | 'imogen'
type SampleProject = 'pay' | 'docks'
type SampleLabel = 'Bug' | 'Payments' | 'Maps' | 'Design'

type SampleIssue = {
  title: string
  status: IssueStatus
  priority: IssuePriority
  holder?: SamplePerson
  passer?: SamplePerson
  nextStep?: string
  daysHeld?: number
  project?: SampleProject
  isInCycle?: boolean
  labels?: SampleLabel[]
  dueInDays?: number
  parentTitle?: string
  waitsOnTitle?: string
  isOnRoadmap?: boolean
  roadmapTitle?: string
  roadmapText?: string
}

export const demoEmail = 'sana@example.com'

export const people: Record<SamplePerson, string> = {
  sana: 'Sana Malik',
  theo: 'Theo Brandt',
  noor: 'Noor Haddad',
  imogen: 'Imogen Clarke',
}

export const labels: { name: SampleLabel; color: ProjectColor }[] = [
  { name: 'Bug', color: 'coral' },
  { name: 'Payments', color: 'teal' },
  { name: 'Maps', color: 'blue' },
  { name: 'Design', color: 'violet' },
]

const depositTitle = 'Hold a deposit before the ride starts'

export const issues: SampleIssue[] = [
  {
    title: 'Let people group rides on one payment',
    status: 'backlog',
    priority: 'none',
    isOnRoadmap: true,
    roadmapTitle: 'Pay for friends in one go',
  },
  {
    title: 'Remember the last dock used',
    status: 'backlog',
    priority: 'low',
    project: 'docks',
    isOnRoadmap: true,
  },
  {
    title: 'Riders charged twice after a dropped connection',
    status: 'todo',
    priority: 'urgent',
    holder: 'sana',
    passer: 'theo',
    nextStep: 'You know payments best. Can you find where the second charge starts?',
    daysHeld: 1,
    labels: ['Bug', 'Payments'],
    dueInDays: 0,
    project: 'pay',
    isInCycle: true,
  },
  {
    title: 'Save more than one card',
    isOnRoadmap: true,
    roadmapText: 'Keep a work card and your own, and pick one before each ride.',
    status: 'todo',
    priority: 'medium',
    holder: 'theo',
    waitsOnTitle: depositTitle,
    project: 'pay',
    isInCycle: true,
  },
  {
    title: 'Warn when a dock is almost full',
    status: 'todo',
    priority: 'high',
    holder: 'theo',
    project: 'docks',
  },
  {
    title: depositTitle,
    isOnRoadmap: true,
    roadmapText:
      'You see how much is held before you unlock, and get it back when you return the bike.',
    labels: ['Payments'],
    dueInDays: 8,
    status: 'in-progress',
    priority: 'high',
    holder: 'sana',
    daysHeld: 2,
    project: 'pay',
    isInCycle: true,
  },
  {
    title: 'Map pin lands one street away from the dock',
    isOnRoadmap: true,
    roadmapTitle: 'Docks exactly where the map says',
    roadmapText: 'No more walking around the block to find your bike.',
    labels: ['Bug', 'Maps'],
    dueInDays: -3,
    status: 'in-progress',
    priority: 'medium',
    holder: 'theo',
    daysHeld: 3,
    project: 'docks',
    isInCycle: true,
  },
  {
    title: 'Show the full cost on the unlock screen',
    parentTitle: depositTitle,
    labels: ['Design'],
    dueInDays: 1,
    status: 'in-review',
    priority: 'medium',
    holder: 'sana',
    passer: 'noor',
    nextStep: 'Is the total clear enough when a deposit is included?',
    project: 'pay',
    isInCycle: true,
  },
  {
    title: 'Refund the deposit when a ride ends early',
    parentTitle: depositTitle,
    labels: ['Payments'],
    status: 'in-review',
    priority: 'high',
    holder: 'imogen',
    passer: 'sana',
    nextStep: 'Please check the refund amount against the pricing plan.',
    daysHeld: 7,
    project: 'pay',
    isInCycle: true,
  },
  {
    title: 'Pay with a saved card',
    parentTitle: depositTitle,
    labels: ['Payments'],
    status: 'done',
    priority: 'high',
    holder: 'sana',
    project: 'pay',
    isInCycle: true,
  },
  {
    title: 'Send a receipt after every ride',
    isOnRoadmap: true,
    status: 'done',
    priority: 'low',
    holder: 'noor',
    project: 'pay',
    isInCycle: true,
  },
]

export const projectDocs = [
  {
    title: 'Pricing plan',
    project: 'pay',
    kind: 'decision',
    isPinned: true,
    lines: ['Unlocking costs €1, then €0.15 a minute.', 'The deposit is €20 and is never charged.'],
  },
  {
    title: 'Call with the bank',
    project: 'pay',
    kind: 'note',
    isPinned: false,
    lines: ['Deposits can be held for up to seven days.', 'Show riders a message while they wait.'],
  },
  {
    title: 'Charge riders only after the bike unlocks',
    project: 'pay',
    kind: 'decision',
    isPinned: false,
    lines: ['Nobody should pay for a bike that stays locked.'],
  },
] as const

export const notes = [
  {
    title: 'How we work',
    icon: 'flag',
    inside: null,
    lines: [
      'Pass an issue on as soon as your part is done.',
      'Say what the next person needs to do.',
    ],
  },
  {
    title: 'Your first week',
    icon: 'cup',
    inside: 'How we work',
    lines: ['Ride a bike to work and write down what annoys you.'],
  },
  {
    title: 'Writing a good next step',
    icon: 'pencil',
    inside: 'How we work',
    lines: ['Start with a verb. One step is enough.'],
  },
  {
    title: 'Meetings',
    icon: 'people',
    inside: null,
    lines: ['One page for each meeting, newest first.'],
  },
  {
    title: 'Winter plan',
    icon: 'cloud',
    inside: 'Meetings',
    lines: ['Bring half the bikes in for service before the first frost.'],
  },
  {
    title: 'Ideas for spring',
    icon: 'flower',
    inside: null,
    lines: ['Guided rides along the harbour.', 'A basket big enough for a dog.'],
  },
] as const
