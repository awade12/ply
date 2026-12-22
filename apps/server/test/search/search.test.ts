import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const line = (...parts: string[]) => ({
  type: 'paragraph',
  content: parts.map((text) => ({ type: 'text', text })),
})

async function startSearch() {
  const { cookie } = await app.signIn('Sana')
  const { organizationId, team } = await app.createWorkspace(cookie)
  const base = `/api/workspaces/${organizationId}`
  const post = async (path: string, body: unknown) => (await app.send(path, body, cookie)).json()
  const project = await post(`${base}/projects`, { name: 'Pay and ride' })
  const addIssue = (title: string, more = {}) =>
    post(`/api/teams/${team.id}/issues`, { title, ...more })
  const addDocument = async (title: string, ...lines: object[]) => {
    const { id } = await post(`/api/projects/${project.id}/documents`, { title })
    const content = { type: 'doc', content: lines }
    await app.send(`/api/documents/${id}`, { title, content, version: 1 }, cookie, 'PUT')
    return id
  }
  const search = async (words: string) =>
    (await app.send(`${base}/search?words=${encodeURIComponent(words)}`, undefined, cookie)).json()
  return { cookie, organizationId, base, addIssue, addDocument, search }
}

describe('search', () => {
  it('finds issues by any words in the title or by their number', async () => {
    const { addIssue, search } = await startSearch()
    const deposit = await addIssue('Hold a deposit before the ride')
    await addIssue('Show the map')
    expect((await search('RIDE deposit')).issues).toMatchObject([{ id: deposit.id }])
    expect((await search('app-1')).issues).toMatchObject([{ id: deposit.id }])
    expect((await search('deposit map')).issues).toEqual([])
  })

  it('finds words inside docs, even when part of a word is bold', async () => {
    const { addDocument, search } = await startSearch()
    const id = await addDocument('Pricing', line('Intro'), line('Keep the de', 'posit small'))
    expect((await search('deposit')).documents).toEqual([
      expect.objectContaining({ id, title: 'Pricing', line: 'Keep the deposit small' }),
    ])
    expect((await search('pricing')).documents).toMatchObject([{ id, line: null }])
    expect((await search('paragraph')).documents).toEqual([])
  })

  it('leaves out deleted docs and treats % and _ as plain letters', async () => {
    const { cookie, addIssue, addDocument, search } = await startSearch()
    const discount = await addIssue('Give 10% off')
    await addIssue('Show the map')
    expect((await search('%')).issues).toMatchObject([{ id: discount.id }])
    expect((await search('_')).issues).toEqual([])
    const id = await addDocument('Old plan', line('Text'))
    await app.send(`/api/documents/${id}`, undefined, cookie, 'DELETE')
    expect((await search('old plan')).documents).toEqual([])
  })

  it('counts what each person has waiting', async () => {
    const { cookie, organizationId, addIssue } = await startSearch()
    const { user } = await (await app.send('/api/auth/get-session', undefined, cookie)).json()
    await addIssue('One', { holderId: user.id })
    await addIssue('Two', { holderId: user.id })
    await addIssue('Finished', { holderId: user.id, status: 'done' })
    const path = `/api/moves/${organizationId}/counts`
    const counts = await (await app.send(path, undefined, cookie)).json()
    expect(counts).toMatchObject([{ holderId: user.id, issueCount: 2 }])
    expect(Date.parse(counts[0].oldest)).toBeGreaterThan(Date.now() - 60_000)
  })

  it('shows outsiders nothing', async () => {
    const { base, organizationId } = await startSearch()
    const outsider = await startSearch()
    for (const path of [`${base}/search?words=a`, `/api/moves/${organizationId}/counts`]) {
      expect((await app.send(path, undefined, outsider.cookie)).status).toBe(404)
    }
  })
})
