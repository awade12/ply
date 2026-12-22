import { createIssueInput, passIssueInput, updateIssueInput } from '@tracker/contract'
import { z } from 'zod'
import { deleteIssue, restoreIssue } from '../../deleted/delete-issue.ts'
import { createIssue } from '../../issue/change/create-issue.ts'
import { passIssue } from '../../issue/change/pass-issue.ts'
import { updateIssue } from '../../issue/change/update-issue.ts'
import { findIssue } from '../../mcp/place/find-issue.ts'
import { type Caller, defineEndpoint } from '../request/endpoint.ts'
import { id, listOf } from '../request/shapes.ts'
import { issueShape, readIssue } from './issue-shape.ts'
import { issueFilters, listIssues } from './list-issues.ts'

const group = 'Issues'
const isId = (value: string) => id.safeParse(value).success

export const issueParams = z.object({
  issue: z
    .string()
    .refine(
      (value) => isId(value) || /^[a-z][a-z0-9]*-\d{1,9}$/i.test(value),
      'Use an id or a key like APP-21',
    )
    .describe('An id, or a key like APP-21'),
})

export async function findIssueId({ database, actor }: Caller, issue: string) {
  return isId(issue) ? issue : (await findIssue(database, actor.organizationId, issue)).id
}

const { position: _position, ...changes } = updateIssueInput.shape

export const issueEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/issues',
    name: 'listIssues',
    about: 'Lists issues, newest first',
    group,
    query: issueFilters,
    answer: listOf(issueShape),
    run: ({ query, ...caller }) => listIssues(caller, query),
  }),
  defineEndpoint({
    method: 'post',
    path: '/issues',
    name: 'createIssue',
    about: 'Creates an issue',
    group,
    body: z.strictObject({ teamId: id, ...createIssueInput.shape }),
    answer: issueShape,
    isNew: true,
    run: async ({ body: { teamId, ...input }, ...caller }) => {
      const created = await createIssue(caller.database, caller.actor.id, teamId, input)
      return readIssue(caller, created.id)
    },
  }),
  defineEndpoint({
    method: 'get',
    path: '/issues/{issue}',
    name: 'getIssue',
    about: 'Reads one issue',
    group,
    params: issueParams,
    answer: issueShape,
    run: async ({ params, ...caller }) =>
      readIssue(caller, await findIssueId(caller, params.issue)),
  }),
  defineEndpoint({
    method: 'patch',
    path: '/issues/{issue}',
    name: 'updateIssue',
    about: 'Changes the fields you send and leaves the rest',
    group,
    params: issueParams,
    body: z.strictObject(changes).partial(),
    answer: issueShape,
    run: async ({ params, body, ...caller }) => {
      const issueId = await findIssueId(caller, params.issue)
      await updateIssue(caller.database, caller.actor.id, issueId, body)
      return readIssue(caller, issueId)
    },
  }),
  defineEndpoint({
    method: 'post',
    path: '/issues/{issue}/pass',
    name: 'passIssue',
    about: 'Passes the move to someone, or to no one with null',
    group,
    params: issueParams,
    body: z.strictObject(passIssueInput.shape),
    answer: issueShape,
    run: async ({ params, body, ...caller }) => {
      const issueId = await findIssueId(caller, params.issue)
      await passIssue(caller.database, caller.actor.id, issueId, body)
      return readIssue(caller, issueId)
    },
  }),
  defineEndpoint({
    method: 'delete',
    path: '/issues/{issue}',
    name: 'deleteIssue',
    about: 'Deletes an issue. It can be restored for 30 days',
    group,
    params: issueParams,
    run: async ({ params, ...caller }) => {
      const issueId = await findIssueId(caller, params.issue)
      await deleteIssue(caller.database, caller.actor.id, issueId)
    },
  }),
  defineEndpoint({
    method: 'post',
    path: '/issues/{issue}/restore',
    name: 'restoreIssue',
    about: 'Brings a deleted issue back. Needs its id, not its key',
    group,
    params: z.object({ issue: id }),
    answer: issueShape,
    run: async ({ params, ...caller }) => {
      await restoreIssue(caller.database, caller.actor.id, params.issue)
      return readIssue(caller, params.issue)
    },
  }),
]
