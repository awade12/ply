import { describe, expect, it } from 'vitest'
import { readAddress } from '../src/features/account/sign-in/server-address.ts'

describe('the address of a Ply', () => {
  it.each([
    ['ply.example.com', 'https://ply.example.com'],
    ['  https://ply.example.com/harbour/issues?team=APP ', 'https://ply.example.com'],
    ['PLY.example.com/', 'https://ply.example.com'],
    ['localhost:3000', 'http://localhost:3000'],
    ['192.168.1.20:3000', 'http://192.168.1.20:3000'],
    ['studio.local', 'http://studio.local'],
    ['https://studio.local', 'https://studio.local'],
  ])('reads %s', (typed, address) => {
    expect(readAddress(typed)).toBe(address)
  })

  it.each(['', '   ', 'ply', 'not an address', 'ply..com', 'ftp://ply.example.com'])(
    'refuses "%s"',
    (typed) => {
      expect(readAddress(typed)).toBeUndefined()
    },
  )

  it('never sends a sign-in over an open connection to the internet', () => {
    expect(readAddress('http://ply.example.com')).toBe('https://ply.example.com')
    expect(readAddress('http://10.evil.com')).toBe('https://10.evil.com')
    expect(readAddress('localhost.evil.com')).toBe('https://localhost.evil.com')
  })
})
