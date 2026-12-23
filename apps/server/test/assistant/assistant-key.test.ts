import { assistantKey, eq } from '@tracker/database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'
import { startAssistant, takeTurn } from './start-chat.ts'
import { goodKey, say, startClaude } from './start-claude.ts'

let app: TestApp
let claude: Awaited<ReturnType<typeof startClaude>>
beforeAll(async () => {
  claude = await startClaude()
  app = await startTestApp({ claudeUrl: claude.url })
})
afterAll(async () => {
  claude.stop()
  await app.stop()
})

describe('the key of the Ply agent', () => {
  it('is locked in the database and never sent back', async () => {
    const { change, organizationId } = await startAssistant(app)
    const [saved] = await app.database
      .select()
      .from(assistantKey)
      .where(eq(assistantKey.organizationId, organizationId))
    expect(saved?.lockedKey).toBeTruthy()
    expect(saved?.lockedKey).not.toContain(goodKey)
    const { body } = await change('GET', '')
    expect(body).toEqual({
      asksFirst: false,
      model: 'claude-opus-5-6',
      isReady: true,
      hasOwnKey: true,
      isShared: false,
      sharedBy: null,
    })
  })

  it('is refused when Anthropic does not know it', async () => {
    const { change } = await startAssistant(app)
    await change('DELETE', '/key')
    const refused = await change('PUT', '/key', { key: 'a-key-that-nobody-ever-made' })
    expect(refused.status).toBe(422)
    expect(refused.body.error).toContain('doesn’t accept this key')
    expect((await change('GET', '')).body.isReady).toBe(false)
  })

  it('counts as missing after it can’t be opened anymore', async () => {
    const { change, organizationId } = await startAssistant(app)
    await app.database
      .update(assistantKey)
      .set({ lockedKey: 'locked with something else' })
      .where(eq(assistantKey.organizationId, organizationId))
    expect((await change('GET', '')).body.isReady).toBe(false)
  })

  it('can be shared, until its owner leaves', async () => {
    const team = await startTeam(app)
    const theo = await team.addPerson('Theo')
    const path = `/workspaces/${team.organizationId}/assistant`
    await team.send(`${path}/key`, { key: goodKey }, 'PUT', theo.cookie)
    expect((await team.send(path)).body).toMatchObject({ isReady: false, sharedBy: null })
    await team.send(path, { isShared: true }, 'PATCH', theo.cookie)
    expect((await team.send(path)).body).toMatchObject({ hasOwnKey: false, sharedBy: 'Theo' })
    claude.willAnswer(say('Hello.'))
    const { chat } = await takeTurn(app, team.cookie, path, { kind: 'ask', text: 'Hi' })
    expect(chat?.entries.at(-1)).toMatchObject({ kind: 'reply', text: 'Hello.' })

    await team.send(`/workspaces/${team.organizationId}/members/${theo.id}`, undefined, 'DELETE')
    expect((await team.send(path)).body.isReady).toBe(false)
    expect(
      await app.database
        .select()
        .from(assistantKey)
        .where(eq(assistantKey.organizationId, team.organizationId)),
    ).toEqual([])
  })

  it('is hidden from people outside the workspace', async () => {
    const { change } = await startAssistant(app)
    const { cookie } = await app.signIn('Outsider')
    expect((await change('GET', '', undefined, cookie)).status).toBe(404)
    expect((await change('PUT', '/key', { key: goodKey }, cookie)).status).toBe(404)
    expect((await change('GET', '/chat', undefined, cookie)).status).toBe(404)
    const asked = await change('POST', '/chat', { kind: 'ask', text: 'Hi' }, cookie)
    expect(asked.status).toBe(404)
  })
})
