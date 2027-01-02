import { expect, it } from 'vitest'
import { showSigns } from '../src/shared/writing/read-markdown.ts'

it('shows signs as people typed them', () => {
  expect(showSigns('Fish &amp; chips &lt;3')).toBe('Fish & chips <3')
})
