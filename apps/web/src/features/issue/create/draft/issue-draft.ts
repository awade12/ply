// The keys keep each line in place while others are added or removed. The server leaves them out.
import type { TemplateIssue } from '@tracker/contract'

export type DraftPart = TemplateIssue['subIssues'][number] & { key: number }
export type IssueDraft = Omit<TemplateIssue, 'subIssues'> & { subIssues: DraftPart[] }

let lastKey = 0

function createKey() {
  lastKey += 1
  return lastKey
}

export const createPart = (): DraftPart => ({
  key: createKey(),
  title: '',
  description: '',
  priority: 'none',
  holderId: null,
  labelIds: [],
})

export const startDraft = (start: Partial<TemplateIssue> = {}): IssueDraft => ({
  title: '',
  description: '',
  priority: 'none',
  holderId: null,
  projectId: null,
  labelIds: [],
  ...start,
  subIssues: (start.subIssues ?? []).map((part) => ({ ...part, key: createKey() })),
})

export function keepHolders(draft: IssueDraft, people: { id: string }[]): IssueDraft {
  const keep = (holderId: string | null) =>
    people.some(({ id }) => id === holderId) ? holderId : null
  return {
    ...draft,
    holderId: keep(draft.holderId),
    subIssues: draft.subIssues.map((part) => ({ ...part, holderId: keep(part.holderId) })),
  }
}

export const listNamedParts = ({ subIssues }: IssueDraft) =>
  subIssues.filter(({ title }) => title.trim())

export function startFrom(next: IssueDraft, draft: IssueDraft, before: IssueDraft): IssueDraft {
  const hasOwnTitle = draft.title.trim() && draft.title !== before.title
  const hasOwnText = draft.description.trim() && draft.description !== before.description
  const texts = hasOwnText ? [draft.description, next.description] : [next.description]
  return {
    ...next,
    title: hasOwnTitle ? draft.title : next.title,
    description: texts.filter(Boolean).join('\n\n'),
  }
}
