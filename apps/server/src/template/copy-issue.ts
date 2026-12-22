import type { selectIssues } from '../issue/read/select-issues.ts'

type Source = Awaited<ReturnType<typeof selectIssues>>[number]

const clearChecks = (text: string) => text.replace(/^(\s*(?:[-*+]|\d+[.)]) \[)[xX]\]/gm, '$1 ]')

const copyText = ({ title, description, priority, holderId, labelIds }: Source) => ({
  title,
  description: clearChecks(description),
  priority,
  holderId,
  labelIds,
})

export const copyIssue = (source: Source, parts: Source[]) => ({
  ...copyText(source),
  projectId: source.projectId,
  subIssues: parts.map(copyText),
})
