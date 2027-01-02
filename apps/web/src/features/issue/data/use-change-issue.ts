import { useMutation, useQueryClient } from '@tanstack/react-query'
import { applyMany, createChangeIssue, createIssueMutation, readJson } from '@tracker/client'
import type { ChangeIssuesInput } from '@tracker/contract'
import { api } from '../../../shared/api/client.ts'

export const useChangeIssue = () => useMutation(createChangeIssue(useQueryClient(), api))

export const useChangeIssues = () =>
  useMutation(
    createIssueMutation(useQueryClient(), {
      send: (json: ChangeIssuesInput) => readJson(api.issues.change.$post({ json })),
      apply: (issue, { issueIds, change }) =>
        issueIds.includes(issue.id) ? applyMany(issue, change) : issue,
    }),
  )
