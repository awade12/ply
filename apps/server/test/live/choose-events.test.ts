import type { LiveEvent } from '@tracker/contract'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { chooseEvents } from '../../src/live/stream/choose-events.ts'
import { startTestApp, type TestApp } from '../support.ts'
import { startLimited } from '../workspace/limit/start-limited.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

it('only tells people about the teams they see, also after that changes', async () => {
  const { organizationId, theo, team, web, project, shared, setTeams } = await startLimited(app)
  const heard: string[] = []
  const hear = chooseEvents(app.database, { id: theo.id, organizationId }, async (event) => {
    heard.push(event.kind)
  })
  const tell = (kind: LiveEvent['kind'], place: Partial<LiveEvent> = {}) =>
    hear({
      kind,
      organizationId,
      teamId: null,
      projectId: null,
      issueId: null,
      ...place,
    } as LiveEvent)
  tell('issue-created', { teamId: web.id })
  tell('issue-passed', { teamId: team.id })
  tell('document-edited')
  tell('project-edited', { projectId: project.id })
  tell('project-created', { projectId: shared.id })
  tell('label-created')
  await vi.waitFor(() => expect(heard).toHaveLength(3))
  expect(heard).toEqual(['issue-passed', 'project-created', 'label-created'])

  await setTeams(null)
  tell('member-changed')
  tell('issue-created', { teamId: web.id })
  tell('document-edited')
  await vi.waitFor(() => expect(heard).toHaveLength(6))
})
