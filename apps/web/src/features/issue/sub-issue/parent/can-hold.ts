import type { Issue } from '../../data/issue-queries.ts'

export const canHold = (moving: Issue[]) => (issue: Issue) =>
  !issue.parentId && !moving.some(({ id, parentId }) => id === issue.id || parentId === issue.id)
