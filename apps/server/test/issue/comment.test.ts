import { eq, event, member, sql, user } from '@tracker/database'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { purgeComments } from '../../src/issue/comment/deleted-comments.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startComment() {
  const { cookie } = await app.signIn('Sana')
  const { organizationId, team } = await app.createWorkspace(cookie)
  const created = await app.send(`/api/teams/${team.id}/issues`, { title: 'Refund' }, cookie)
  const { id, number } = await created.json()
  await app.send(`/api/issues/${id}/comments`, { text: 'Looks rihgt' }, cookie)
  const readComments = async () => {
    const response = await app.send(`/api/teams/${team.id}/issues/${number}`, undefined, cookie)
    const { events } = await response.json()
    return events.filter(({ kind }: { kind: string }) => kind === 'commented')
  }
  const [comment] = await readComments()
  return { cookie, organizationId, path: `/api/comments/${comment.id}`, comment, readComments }
}

it('edits, deletes and brings back your own comment', async () => {
  const { cookie, path, readComments } = await startComment()

  await app.send(path, { text: 'Looks right' }, cookie, 'PATCH')
  const edited = await readComments()
  expect(edited).toMatchObject([{ detail: { text: 'Looks right', editedAt: expect.any(String) } }])

  await app.send(path, undefined, cookie, 'DELETE')
  expect(await readComments()).toEqual([])
  expect((await app.send(path, { text: 'Again' }, cookie, 'PATCH')).status).toBe(404)

  await app.send(`${path}/restore`, undefined, cookie, 'POST')
  expect(await readComments()).toEqual(edited)
})

it('leaves comments alone for everyone but their author', async () => {
  const { organizationId, path, comment, readComments } = await startComment()
  const teammate = await app.signIn('Theo')
  const [person] = await app.database.select().from(user).where(eq(user.email, teammate.email))
  if (!person) throw new Error('The teammate was not saved')
  await app.database.insert(member).values({
    id: person.id,
    organizationId,
    userId: person.id,
    role: 'member',
    createdAt: new Date(),
  })

  const attempts = await Promise.all([
    app.send(path, { text: 'Mine now' }, teammate.cookie, 'PATCH'),
    app.send(path, undefined, teammate.cookie, 'DELETE'),
    app.send(`${path}/restore`, undefined, teammate.cookie, 'POST'),
  ])
  expect(attempts.map(({ status }) => status)).toEqual([404, 404, 404])
  expect(await readComments()).toEqual([comment])
})

it('erases a deleted comment after a day', async () => {
  const { cookie, path, comment } = await startComment()
  const findSaved = () => app.database.select().from(event).where(eq(event.id, comment.id))

  await app.send(path, undefined, cookie, 'DELETE')
  await purgeComments(app.database)
  expect(await findSaved()).toHaveLength(1)

  await app.database
    .update(event)
    .set({ detail: sql`${event.detail} || '{"deletedAt":"2026-01-01T00:00:00Z"}'` })
    .where(eq(event.id, comment.id))
  await purgeComments(app.database)
  expect(await findSaved()).toHaveLength(0)
})

it('shows who reacted, and lets people take it back', async () => {
  const { cookie, path, comment, readComments } = await startComment()
  const readReactions = async () => (await readComments())[0].reactions

  await app.send(`${path}/reactions/heart`, undefined, cookie, 'PUT')
  await app.send(`${path}/reactions/heart`, undefined, cookie, 'PUT')
  await app.send(`${path}/reactions/party`, undefined, cookie, 'PUT')
  expect(await readReactions()).toEqual([
    { name: 'heart', personIds: [comment.actorId] },
    { name: 'party', personIds: [comment.actorId] },
  ])
  await app.send(`${path}/reactions/heart`, undefined, cookie, 'DELETE')
  expect(await readReactions()).toEqual([{ name: 'party', personIds: [comment.actorId] }])

  const outsider = await app.signIn('Imogen')
  const attempts = await Promise.all([
    app.send(`${path}/reactions/heart`, undefined, outsider.cookie, 'PUT'),
    app.send(`${path}/reactions/party`, undefined, outsider.cookie, 'DELETE'),
    app.send(`${path}/reactions/shrug`, undefined, cookie, 'PUT'),
  ])
  expect(attempts.map(({ status }) => status)).toEqual([404, 404, 400])

  await app.send(path, undefined, cookie, 'DELETE')
  expect((await app.send(`${path}/reactions/eyes`, undefined, cookie, 'PUT')).status).toBe(404)
})
