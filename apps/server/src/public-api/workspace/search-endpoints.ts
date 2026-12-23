import { searchInput } from '@tracker/contract'
import { z } from 'zod'
import { findDocuments } from '../../search/find-documents.ts'
import { findIssues } from '../../search/find-issues.ts'
import { splitWords } from '../../search/match-words.ts'
import { issueShape, loadNames, showIssue } from '../issue/issue-shape.ts'
import { defineEndpoint } from '../request/endpoint.ts'
import { id } from '../request/shapes.ts'

const foundDoc = z.object({
  id,
  projectId: id.nullable().describe('Null for a note that belongs to the whole workspace'),
  title: z.string(),
  line: z.string().nullable().describe('The line that matched'),
})

export const searchEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/search',
    name: 'search',
    about: 'The best few issues by title or key, and docs by title or text',
    group: 'Workspace',
    query: z.strictObject({ words: searchInput.shape.words }),
    answer: z.object({ issues: z.array(issueShape), docs: z.array(foundDoc) }),
    run: async ({ query, ...caller }) => {
      const { database, actor } = caller
      const words = splitWords(query.words)
      const [issues, docs, names] = await Promise.all([
        findIssues(database, actor.organizationId, words),
        findDocuments(database, actor.organizationId, words),
        loadNames(caller),
      ])
      return { issues: issues.map((issue) => showIssue(issue, names)), docs }
    },
  }),
]
