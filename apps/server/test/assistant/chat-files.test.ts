import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'
import { startAssistant } from './start-chat.ts'
import { openFile, refuse, say, startClaude } from './start-claude.ts'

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

const file = (name: string, start: string | number[]) => ({
  name,
  data: Buffer.from(start as string).toString('base64'),
})
const picture = file('lock.png', [0x89, 0x50, 0x4e, 0x47, 1, 2, 3])
const sheet = file('prices.xlsx', [0x50, 0x4b, 3, 4, 0, 0])
const lastMessages = () => claude.sent.at(-1)?.messages ?? []

describe('files in a chat', () => {
  it('go straight to Claude when it can read them', async () => {
    const { ask } = await startAssistant(app)
    const files = [picture, file('plan.pdf', '%PDF-1.7 plan'), file('notes.md', '# Café')]
    claude.willAnswer(say('A lock.'))
    const { chat } = await ask('What is this?', undefined, files)
    expect(chat?.entries[0]).toMatchObject({
      text: 'What is this?',
      files: ['lock.png', 'plan.pdf', 'notes.md'],
    })
    const [message, ...others] = lastMessages()
    expect(others).toEqual([])
    expect(message?.content.slice(2, 5)).toMatchObject([
      { type: 'image', source: { media_type: 'image/png', data: picture.data } },
      { type: 'document', title: 'plan.pdf', source: { media_type: 'application/pdf' } },
      { type: 'document', title: 'notes.md', source: { type: 'text', data: '# Café' } },
    ])
  })

  it('are opened with code otherwise, in the same place, and deleted with the chat', async () => {
    const { ask, change } = await startAssistant(app)
    await ask('Hi')
    const before = lastMessages()
    claude.willAnswer(openFile('Three prices.'))
    const { chat } = await ask('Add these up', undefined, [sheet])
    expect(chat?.entries.slice(2)).toMatchObject([
      { files: ['prices.xlsx'] },
      { kind: 'step', tool: 'open_files', state: 'done' },
      { text: 'Three prices.' },
    ])
    expect(claude.uploads.at(-1)).toContain('prices.xlsx')
    const sent = lastMessages()
    expect(sent.slice(0, before.length)).toEqual(before)
    expect(sent.at(-1)).toMatchObject({ role: 'system', content: [{ type: 'tool_addition' }, {}] })
    const upload = sent.at(-2)?.content.find(({ type }) => type === 'container_upload')

    await ask('And again', undefined, [sheet])
    expect(claude.sent.at(-1)?.container).toBe('container_1')
    expect(lastMessages().filter(({ role }) => role === 'system')).toHaveLength(1)
    await change('DELETE', '/chat')
    expect(claude.deleted).toContain(upload?.file_id)
  })

  it('leave the chat when Claude can’t open them', async () => {
    const { ask, change } = await startAssistant(app)
    claude.willAnswer(refuse('The PDF specified is password protected.'))
    const { news } = await ask('Read it', undefined, [file('secret.pdf', '%PDF-1.7')])
    expect(news.at(-1)).toMatchObject({
      isUndone: true,
      error: expect.stringContaining('password'),
    })
    expect((await change('GET', '/chat')).body).toMatchObject({ entries: [], isUnfinished: false })
    claude.willAnswer(say('Hello.'))
    expect((await ask('Hi')).chat?.entries).toHaveLength(2)
  })

  it('goes on after a paused answer, and after one that never came', async () => {
    const { ask } = await startAssistant(app)
    claude.willAnswer({ ...openFile('One,'), reason: 'pause_turn' }, say(' two.'))
    const { chat } = await ask('Count', undefined, [sheet])
    expect(chat?.entries.at(-1)).toMatchObject({ kind: 'reply', text: 'two.' })
    expect(lastMessages().at(-1)).toMatchObject({ role: 'assistant' })
    expect(claude.sent.at(-1)?.container).toBe('container_1')
  })

  it('have a limit', async () => {
    const { ask } = await startAssistant(app)
    const files = Array.from({ length: 11 }, () => picture)
    await expect(ask('Look', undefined, files)).rejects.toThrow('400')
    expect((await ask('Look', undefined, [file('a.txt', '')]).catch(String)).toString()).toContain(
      '400',
    )
  })
})
