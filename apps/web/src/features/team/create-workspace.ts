import { readJson } from '@tracker/client'
import type { CreateTeamInput } from '@tracker/contract'
import { authClient } from '../../shared/api/auth-client.ts'
import { api } from '../../shared/api/client.ts'

const slugSuffixLength = 5

function slugFor(name: string) {
  const words = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const suffix = crypto.randomUUID().slice(0, slugSuffixLength)
  return [words, suffix].filter(Boolean).join('-')
}

export async function createWorkspace(name: string) {
  const { data, error } = await authClient.organization.create({ name, slug: slugFor(name) })
  if (error) throw new Error(error.message ?? 'The workspace was not created. Try again.')
  return data
}

export function createTeam(json: CreateTeamInput) {
  return readJson(api.teams.$post({ json }))
}
