import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

it('tells open browsers when an issue is created', async () => {
  const { cookie } = await app.signIn('Sana')
  const { organizationId, team } = await app.createWorkspace(cookie)

  const response = await app.send(`/api/live/${organizationId}`, undefined, cookie)
  expect(response.headers.get('content-encoding')).toBe('identity')
  const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader()
  if (!reader) throw new Error('No live stream')
  await reader.read()

  await app.send(`/api/teams/${team.id}/issues`, { title: 'Refund' }, cookie)
  let received = ''
  while (!received.includes('issue-created')) received += (await reader.read()).value
  expect(received).toContain(team.id)
  await reader.cancel()
})
