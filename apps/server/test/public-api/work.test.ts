import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'
import { startKey } from './start-key.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

describe('public API', () => {
  it('takes an issue from start to finish by its key', async () => {
    const { team, call, addPerson } = await startKey(app)
    const theo = await addPerson('Theo')
    const { body: created } = await call('/issues', { teamId: team.id, title: 'Check the backup' })
    expect(created).toMatchObject({ key: 'APP-1', status: 'todo', holderId: null, labelIds: [] })
    expect(created.url).toMatch(/\/APP\/1$/)

    const passed = await call('/issues/app-1/pass', { holderId: theo.id, nextStep: 'It failed' })
    expect(passed.body).toMatchObject({ holderId: theo.id, nextStep: 'It failed' })
    expect((await call('/moves')).body.waiting).toMatchObject([{ key: 'APP-1' }])
    const changed = await call('/issues/APP-1', { status: 'done' }, 'PATCH')
    expect(changed.body.finishedAt).not.toBeNull()

    expect(await call('/issues/APP-1', undefined, 'DELETE')).toEqual({ status: 204, body: null })
    expect((await call('/issues/APP-1')).status).toBe(404)
    const restored = await call(`/issues/${created.id}/restore`, undefined, 'POST')
    expect(restored.body.key).toBe('APP-1')
  })

  it('pages through issues without skipping or repeating any', async () => {
    const { team, call } = await startKey(app)
    for (let number = 1; number <= 5; number += 1) {
      await call('/issues', { teamId: team.id, title: `Issue ${number}` })
    }
    const seen: string[] = []
    let next = ''
    do {
      const { body } = await call(`/issues?limit=2${next && `&cursor=${next}`}`)
      seen.push(...body.data.map(({ key }: { key: string }) => key))
      if (!next) await call('/issues', { teamId: team.id, title: 'Arrived meanwhile' })
      next = body.nextCursor
    } while (next)
    expect(seen).toEqual(['APP-5', 'APP-4', 'APP-3', 'APP-2', 'APP-1'])
  })

  it('filters issues', async () => {
    const { team, call } = await startKey(app)
    const { you } = (await call('/workspace')).body
    const label = (await call('/labels', { name: 'Bug', color: 'coral' })).body
    const start = { teamId: team.id }
    await call('/issues', { ...start, title: 'Mine', holderId: you.id, status: 'in-progress' })
    await call('/issues', { ...start, title: 'Labelled', labelIds: [label.id], status: 'done' })
    const read = async (filter: string) =>
      (await call(`/issues?${filter}`)).body.data.map(({ title }: { title: string }) => title)
    expect(await read('holderId=me')).toEqual(['Mine'])
    expect(await read('holderId=none')).toEqual(['Labelled'])
    expect(await read(`labelId=${label.id}`)).toEqual(['Labelled'])
    expect(await read('status=done,in-progress')).toHaveLength(2)
    expect(await read('status=backlog')).toEqual([])
    expect(await read('updatedSince=2020-01-01T00:00:00Z')).toHaveLength(2)
    expect(await read('updatedSince=2099-01-01T00:00:00Z')).toEqual([])
  })

  it('reads, writes and pages comments', async () => {
    const { team, call } = await startKey(app)
    await call('/issues', { teamId: team.id, title: 'Talk' })
    const first = await call('/issues/APP-1/comments', { text: 'One' })
    expect(first).toMatchObject({ status: 201, body: { text: 'One', through: 'Night script' } })
    await call('/issues/APP-1/comments', { text: 'Two' })
    const { body: page } = await call('/issues/APP-1/comments?limit=1')
    const { body: rest } = await call(`/issues/APP-1/comments?cursor=${page.nextCursor}`)
    expect(rest).toMatchObject({ data: [{ text: 'Two' }], nextCursor: null })
    const path = `/comments/${first.body.id}`
    expect((await call(path, { text: 'Uno' }, 'PATCH')).body.editedAt).not.toBeNull()
    expect((await call(path, undefined, 'DELETE')).status).toBe(204)
    expect((await call('/issues/APP-1/comments')).body.data).toHaveLength(1)
    expect((await call(`${path}/restore`, undefined, 'POST')).body.text).toBe('Uno')

    const reacted = await call(`${path}/reactions`, { name: 'eyes' })
    expect(reacted.body.reactions).toEqual([{ name: 'eyes', personIds: [first.body.authorId] }])
    expect((await call(`${path}/reactions/eyes`, undefined, 'DELETE')).status).toBe(204)
    expect((await call('/issues/APP-1/comments')).body.data[0].reactions).toEqual([])
  })

  it('plans projects, docs, cycles and labels', async () => {
    const { team, call } = await startKey(app)
    const { body: project } = await call('/projects', { name: 'Pay and ride' })
    expect(project).toMatchObject({ status: 'planned', issueCount: 0 })
    const changed = await call(`/projects/${project.id}`, { status: 'in-progress' }, 'PATCH')
    expect(changed.body.status).toBe('in-progress')

    const docs = `/projects/${project.id}/docs`
    const { body: doc } = await call(docs, { title: 'Plan', text: '# Goal\n\nRide.' })
    expect(doc.text).toContain('# Goal')
    const edit = { version: doc.version, text: 'Ride more.', isPinned: true }
    const edited = await call(`/docs/${doc.id}`, edit, 'PATCH')
    expect(edited.body).toMatchObject({ text: 'Ride more.', isPinned: true, title: 'Plan' })
    expect((await call(`/docs/${doc.id}`, edit, 'PATCH')).body.error.code).toBe('conflict')
    expect((await call(`/docs/${doc.id}`, { text: 'Blind' }, 'PATCH')).status).toBe(400)
    expect((await call(docs)).body.data).toHaveLength(1)
    const { body: note } = await call('/docs', { title: 'Ideas', text: 'Ride.' })
    expect(note.hasCover).toBe(true)
    const plain = await call(`/docs/${note.id}`, { hasCover: false }, 'PATCH')
    expect(plain.body).toMatchObject({ hasCover: false, icon: note.icon })
    expect((await call(`/docs/${doc.id}`, undefined, 'DELETE')).status).toBe(204)
    expect((await call(`/docs/${doc.id}/restore`, undefined, 'POST')).body.id).toBe(doc.id)

    const start = { teamId: team.id, startsOn: '2026-12-21', weeks: 2 }
    const { body: cycle } = await call('/cycles', start)
    expect(cycle).toMatchObject({ endsOn: '2027-01-03', issueCount: null })
    expect((await call('/cycles', start)).status).toBe(409)
    const finish = { today: '2027-01-04', leftovers: 'next-cycle' }
    expect((await call(`/cycles/${cycle.id}/finish`, finish)).body.next.number).toBe(2)
    expect((await call(`/cycles?teamId=${team.id}`)).body.data).toHaveLength(2)

    const { body: label } = await call('/labels', { name: 'Bug', color: 'coral' })
    expect((await call(`/labels/${label.id}`, { name: 'Broken' }, 'PATCH')).body.name).toBe(
      'Broken',
    )
    expect((await call(`/labels/${label.id}`, undefined, 'DELETE')).status).toBe(204)
    expect((await call('/labels')).body).toEqual({ data: [], nextCursor: null })
    expect((await call(`/projects/${project.id}`, undefined, 'DELETE')).status).toBe(204)
    expect((await call(`/projects/${project.id}/restore`, undefined, 'POST')).status).toBe(200)
  })

  it('finds teams, people and work', async () => {
    const { team, call } = await startKey(app)
    await call('/issues', { teamId: team.id, title: 'Broken backup' })
    expect((await call('/teams')).body.data).toEqual([{ id: team.id, code: 'APP', name: 'App' }])
    expect((await call('/people')).body.data).toMatchObject([{ name: 'Sana', isAgent: false }])
    expect((await call('/search?words=backup')).body.issues).toMatchObject([{ key: 'APP-1' }])
  })
})
