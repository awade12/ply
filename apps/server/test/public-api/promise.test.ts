import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { endpoints } from '../../src/public-api/endpoints.ts'
import { createPublicApi } from '../../src/public-api/public-api.ts'
import { messages } from '../../src/webhook/message/message-shapes.ts'
import { startTestApp, type TestApp } from '../support.ts'
import { startKey } from './start-key.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const readPage = (name: string) =>
  readFileSync(new URL(`../../../../docs/connect/${name}.md`, import.meta.url), 'utf8')

const listEndpoints = () =>
  endpoints.map(({ method, path }) => `${method.toUpperCase()} ${path}`).sort()

describe('what the public API promises', () => {
  it('answers every mistake in the same shape', async () => {
    const { team, call } = await startKey(app)
    const wrong = await call('/issues', { teamId: team.id, title: '', holder: 'Theo' })
    expect(wrong.status).toBe(400)
    expect(wrong.body.error.code).toBe('invalid_input')
    const fields = wrong.body.error.problems.map(({ field }: { field: string }) => field)
    expect(fields).toContain('title')
    expect(wrong.body.error.message).toContain('holder')

    const codes = await Promise.all([
      call('/issues?color=red'),
      call('/issues?limit=1000'),
      call('/issues/nonsense'),
      call('/issues/APP-99'),
      call('/nothing-here'),
      call('/issues', undefined, 'POST'),
      call('/issues', { teamId: team.id, title: 'x', description: 'x'.repeat(1_100_000) }),
    ])
    expect(codes.map(({ body }) => body.error.code)).toEqual([
      'invalid_input',
      'invalid_input',
      'invalid_input',
      'not_found',
      'not_found',
      'invalid_input',
      'too_large',
    ])
  })

  it('says how to send a key', async () => {
    const missing = await app.request('http://localhost:5173/api/v1/teams')
    expect(missing.status).toBe(401)
    expect(missing.headers.get('www-authenticate')).toBe('Bearer')
    expect((await missing.json()).error).toMatchObject({ code: 'invalid_key', problems: [] })
  })

  it('slows down a key that asks too much, and says when to come back', async () => {
    const limited = createPublicApi(app.services, 2)
    const { fetchRaw } = await startKey(app, limited.request, '')
    const first = await fetchRaw('/teams')
    expect(first.headers.get('ratelimit-remaining')).toBe('1')
    await fetchRaw('/teams')
    const refused = await fetchRaw('/teams')
    expect(refused.status).toBe(429)
    expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(0)
    expect((await refused.json()).error.code).toBe('too_many_requests')
  })

  it('has a reference with every endpoint and no loose ends', async () => {
    const response = await app.request('http://localhost:5173/api/v1/openapi.json')
    const reference = await response.json()
    const described = Object.entries<Record<string, unknown>>(reference.paths).flatMap(
      ([path, methods]) => Object.keys(methods).map((method) => `${method.toUpperCase()} ${path}`),
    )
    expect(described.sort()).toEqual(listEndpoints())
    const pointers = JSON.stringify(reference).matchAll(/"\$ref":"([^"]+)"/g)
    for (const [, pointer = ''] of pointers) {
      const name = pointer.replace('#/components/schemas/', '')
      expect(Object.keys(reference.components.schemas)).toContain(name)
    }
    expect(reference.components.schemas.Issue.properties.key.type).toBe('string')
  })

  it('has a guide that lists every endpoint', () => {
    const guide = readPage('api')
    const listed = [...guide.matchAll(/^\| `([A-Z]+ [^`?]+)/gm)].map(([, name]) => name)
    expect(listed.sort()).toEqual(listEndpoints())

    const types = [...readPage('webhooks').matchAll(/^\| `([a-z]+(?:\.[a-z]+)?)` /gm)].map(
      ([, name]) => name,
    )
    for (const { type } of messages) expect(types).toContain(type)
  })
})
