import type { IconName } from '../../ui/icon.tsx'

type IssueAction = 'new-issue' | 'existing-issue'
export type SlashAction = 'heading' | 'list' | 'checklist' | 'image' | 'link' | IssueAction

export type SlashChoice = {
  action: SlashAction
  label: string
  hint: string
  icon: IconName
  words: string
}

const textChoices: SlashChoice[] = [
  { action: 'heading', label: 'Heading', hint: '#', icon: 'heading', words: 'title section' },
  { action: 'list', label: 'List', hint: '-', icon: 'list', words: 'bullet points' },
  {
    action: 'checklist',
    label: 'Checklist',
    hint: '[ ]',
    icon: 'checklist',
    words: 'todo task list',
  },
  {
    action: 'image',
    label: 'Image',
    hint: 'or paste one',
    icon: 'image',
    words: 'picture photo screenshot',
  },
  { action: 'link', label: 'Link', hint: '⌘K', icon: 'link', words: 'url web address' },
]

const issueChoices: SlashChoice[] = [
  { action: 'new-issue', label: 'New issue', hint: 'starts here', icon: 'plus', words: 'create' },
  {
    action: 'existing-issue',
    label: 'Existing issue',
    hint: 'find by name',
    icon: 'search',
    words: 'add find',
  },
]

export function findChoices(query: string, hasIssues: boolean) {
  const start = query.toLowerCase()
  const choices = hasIssues ? [...textChoices, ...issueChoices] : textChoices
  return choices.filter(({ label, words }) =>
    `${label} ${words}`
      .toLowerCase()
      .split(' ')
      .some((word) => word.startsWith(start)),
  )
}
