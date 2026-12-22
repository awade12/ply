import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { watchMentions } from '../../src/notification/mention/watch-mentions.ts'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
let stopWatching: () => Promise<void>
beforeAll(async () => {
  app = await startTestApp()
  stopWatching = watchMentions(app.services, 200)
})
afterAll(async () => {
  await stopWatching()
  await app.stop()
})

const settle = () => new Promise((resolve) => setTimeout(resolve, 600))

async function startQuestion() {
  const work = await startTeam(app)
  const { send, addPerson, createIssue, organizationId } = work
  const theo = await addPerson('Theo')
  const endpoint = `https://fcm.googleapis.com/fcm/send/${randomUUID()}`
  const device = { endpoint, keys: { p256dh: 'public', auth: 'secret' } }
  await send('/notifications/devices', device, undefined, theo.cookie)
  const issue = await createIssue({ title: 'Deposit' })
  const readMessages = () =>
    app.pushes.filter((push) => push.device.endpoint === endpoint).map(({ message }) => message)
  const readMentions = async () =>
    (await send(`/moves/${organizationId}`, undefined, undefined, theo.cookie)).body.mentions
  const comment = (text: string, as?: string) =>
    send(`/issues/${issue.id}/comments`, { text }, undefined, as)
  return { ...work, theo, issue, readMessages, readMentions, comment }
}

it('tells the person once, and stays until they answer', async () => {
  const { theo, issue, readIssue, readMessages, readMentions, comment, send } =
    await startQuestion()
  const text = `Is **three** right, [@Theo](person:${theo.id})?`
  await comment(text)
  await vi.waitFor(() => expect(readMessages()).toHaveLength(1), 3000)
  const [mention] = await readMentions()
  expect(mention).toMatchObject({ text, title: 'Deposit', number: issue.number })
  expect(readMessages()).toMatchObject([
    {
      title: `Sana mentioned you in APP-${issue.number}`,
      body: 'Deposit\nIs three right, @Theo?',
      url: expect.stringMatching(new RegExp(`/APP/${issue.number}#comment-${mention.commentId}$`)),
    },
  ])
  expect((await readIssue(issue.number)).issue.holderId).toBeNull()

  await send(`/comments/${mention.commentId}`, { text: `${text} Or four?` }, 'PATCH')
  await settle()
  expect(readMessages()).toHaveLength(1)

  await comment('Three is right', theo.cookie)
  expect(await readMentions()).toEqual([])
})

it('lets the person say they have got it, and nobody else', async () => {
  const { theo, comment, readMentions, send } = await startQuestion()
  await comment(`FYI [@Theo](person:${theo.id})`)
  const [{ commentId }] = await readMentions()
  expect((await send(`/comments/${commentId}/done`, undefined, 'POST')).status).toBe(404)
  const done = await send(`/comments/${commentId}/done`, undefined, 'POST', theo.cookie)
  expect(done.status).toBe(200)
  expect(await readMentions()).toEqual([])
})

it('follows edits and deletes, and leaves out people from outside', async () => {
  const { theo, issue, readIssue, readMessages, readMentions, comment, send } =
    await startQuestion()
  const outsider = await startTeam(app)
  const stranger = await outsider.addPerson('Noor')
  await comment(`Hello [@Noor](person:${stranger.id})`)
  const { events } = await readIssue(issue.number)
  const { id } = events.at(-1)
  expect(await readMentions()).toEqual([])
  const theirs = `/moves/${outsider.organizationId}`
  const { body } = await outsider.send(theirs, undefined, undefined, stranger.cookie)
  expect(body.mentions).toEqual([])

  await send(`/comments/${id}`, { text: `Hello [@Theo](person:${theo.id})` }, 'PATCH')
  await vi.waitFor(() => expect(readMessages()).toHaveLength(1), 3000)
  expect(await readMentions()).toHaveLength(1)

  await send(`/comments/${id}`, undefined, 'DELETE')
  expect(await readMentions()).toEqual([])
  await send(`/comments/${id}/restore`, undefined, 'POST')
  expect(await readMentions()).toHaveLength(1)
  await send(`/comments/${id}`, { text: 'Never mind' }, 'PATCH')
  expect(await readMentions()).toEqual([])
})
