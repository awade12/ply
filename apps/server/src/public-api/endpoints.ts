import { fileEndpoints } from './file/file-endpoints.ts'
import { commentEndpoints } from './issue/comment-endpoints.ts'
import { issueEndpoints } from './issue/issue-endpoints.ts'
import { cycleEndpoints } from './plan/cycle-endpoints.ts'
import { docEndpoints } from './plan/doc/doc-endpoints.ts'
import { docListEndpoints } from './plan/doc/doc-list-endpoints.ts'
import { projectEndpoints } from './plan/project-endpoints.ts'
import { labelEndpoints } from './workspace/label-endpoints.ts'
import { searchEndpoints } from './workspace/search-endpoints.ts'
import { templateEndpoints } from './workspace/template-endpoints.ts'
import { workspaceEndpoints } from './workspace/workspace-endpoints.ts'

export const endpoints = [
  ...workspaceEndpoints,
  ...searchEndpoints,
  ...issueEndpoints,
  ...commentEndpoints,
  ...fileEndpoints,
  ...projectEndpoints,
  ...docListEndpoints,
  ...docEndpoints,
  ...cycleEndpoints,
  ...labelEndpoints,
  ...templateEndpoints,
]
