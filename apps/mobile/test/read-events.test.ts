import { describe, expect, it } from 'vitest'
import { readEvents } from '../src/shared/data/server/read-events.ts'

describe('live updates', () => {
  it('waits for the rest of a message', () => {
    const first = readEvents('id: 1\ndata: {"kind":"commented"}\n\ndata: {"kind":"iss')
    expect(first.kinds).toEqual(['commented'])
    expect(readEvents(`${first.rest}ue-passed"}\n\n`)).toEqual({
      kinds: ['issue-passed'],
      rest: '',
    })
  })

  it('skips the empty messages that keep the line open', () => {
    expect(readEvents('event: ping\ndata: \n\ndata:\n\n: hello\n\n').kinds).toEqual([])
  })

  it('accepts a kind that is newer than the app', () => {
    expect(readEvents('data: {"kind":"something-new"}\n\n').kinds).toEqual(['something-new'])
  })
})
