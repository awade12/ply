import type { LiveEvent } from '@tracker/contract'
import type { Connection } from '@tracker/database'
import { expect, it } from 'vitest'
import { createEventFeed } from '../../src/live/event-feed.ts'

const news: LiveEvent = {
  id: null,
  kind: 'board-turn',
  organizationId: 'harbour',
  teamId: null,
  projectId: null,
  issueId: null,
}

it('keeps telling a refreshed page about changes after the old one is gone', async () => {
  let send = (_payload: string) => {}
  const listen = async (_channel: string, onNotify: typeof send) => {
    send = onNotify
  }
  const feed = await createEventFeed({ listen } as unknown as Connection)
  const heard: string[] = []

  const leaveOld = feed.subscribe('harbour', () => heard.push('old'))
  leaveOld()
  const leaveNew = feed.subscribe('harbour', () => heard.push('new'))
  leaveOld()
  send(JSON.stringify(news))
  expect(heard).toEqual(['new'])

  leaveNew()
  send(JSON.stringify(news))
  expect(heard).toEqual(['new'])
})
