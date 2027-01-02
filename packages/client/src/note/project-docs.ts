import type { DocumentSummary, Person } from '../api/work.ts'
import { describeMoment } from '../words/days.ts'
import { shortenName } from '../words/person.ts'

const maxDocs = 5

export function describeEditor(document: DocumentSummary, people: Person[]) {
  const editor = people.find(({ id }) => id === document.editorId)
  const time = describeMoment(document.updatedAt)
  return editor ? `${shortenName(editor)}, ${time}` : time
}

export function pickDocs(documents: DocumentSummary[]) {
  const pinned = documents.filter(({ isPinned }) => isPinned)
  const hasPinned = pinned.length > 0
  return {
    title: hasPinned ? 'Pinned docs' : 'Docs',
    shown: (hasPinned ? pinned : documents).slice(0, maxDocs),
  }
}
