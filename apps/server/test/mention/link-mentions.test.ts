import { findMentionedIds, readMention, showMentions, writeMention } from '@tracker/contract'
import { expect, it } from 'vitest'
import { linkMentions } from '../../src/mcp/turn/link-mentions.ts'
import { connect, startWork } from '../agent/connect-agent.ts'
import { startTestApp } from '../support.ts'

const people = [
  { id: 'theo', name: 'Theo Berg' },
  { id: 'noor', name: 'Noor Ali' },
  { id: 'noor-2', name: 'Noor Haddad' },
]

it('finds the people an app wrote about', () => {
  const link = (text: string) => linkMentions(text, people)
  expect(link('@Theo, is it?')).toBe('[@Theo Berg](person:theo), is it?')
  expect(link('Ask @theo berg.')).toBe('Ask [@Theo Berg](person:theo).')
  expect(link('@Noor Haddad knows')).toBe('[@Noor Haddad](person:noor-2) knows')
  for (const text of ['@Noor', '@Theodore', 'me@theo', '`@Theo`', '```\n@Theo\n```']) {
    expect(link(text)).toBe(text)
  }
  expect(link(link('@Theo'))).toBe('[@Theo Berg](person:theo)')
})

it('keeps unusual names', () => {
  const attrs = { personId: 'x-1', name: 'Ana [QA] \\ Ruiz' }
  const written = writeMention(attrs)
  expect(readMention(written)).toEqual({ raw: written, attrs })
  expect(showMentions(`Hi ${written}!`)).toBe('Hi @Ana [QA] \\ Ruiz!')
  expect(findMentionedIds(`${written} ${written}`)).toEqual(['x-1'])
})

it('lets an agent mention a person', async () => {
  const app = await startTestApp()
  const work = await startWork(app)
  await work.giveIssue('Deposit')
  const { call } = await connect(app, work.agent.key)
  const added = await call('add_comment', { issue: 'APP-1', text: 'Is 3 right, @Sana?' })
  expect(added.text).toContain('It mentions Sana')
  const { mentions } = await work.read(`/moves/${work.organizationId}`)
  expect(mentions).toMatchObject([{ actorId: work.agent.id, number: 1 }])
  expect((await call('read_issue', { issue: 'APP-1' })).text).toContain('Is 3 right, @Sana?')

  const readComment = async () => {
    const { activity } = JSON.parse((await call('read_issue', { issue: 'APP-1' })).text)
    return activity.find(({ did }: { did: string }) => did === 'commented')
  }
  const { comment } = await readComment()
  await call('react_to_comment', { issue: 'APP-1', comment, reaction: 'eyes' })
  expect((await readComment()).reactions).toEqual([{ name: 'eyes', from: ['Coding agent'] }])
  await work.giveIssue('Another')
  const elsewhere = { issue: 'APP-2', comment, reaction: 'heart' }
  expect((await call('react_to_comment', elsewhere)).isError).toBe(true)
  await app.stop()
})
