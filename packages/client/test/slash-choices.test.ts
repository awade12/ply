import { expect, it } from 'vitest'
import { findChoices } from '../src/writing/slash-choices.ts'

const find = (query: string, hasIssues = true) =>
  findChoices(query, hasIssues).map(({ action }) => action)

it('finds what to add by its name or by another word for it', () => {
  expect(find('che')).toEqual(['checklist'])
  expect(find('photo')).toEqual(['image'])
  expect(find('nothing')).toEqual([])
})

it('offers issues only where they can stand in the text', () => {
  expect(find('', false)).not.toContain('new-issue')
  expect(find('')).toContain('new-issue')
})
