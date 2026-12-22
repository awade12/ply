import { type SQL, sql } from '@tracker/database'

const maxWords = 8

export const splitWords = (text: string) => text.trim().split(/\s+/).slice(0, maxWords)

export function hasEveryWord(text: SQL, words: string[]) {
  const checks = words.map((word) => {
    const pattern = `%${word.replace(/[\\%_]/g, '\\$&')}%`
    return sql`${text} ilike ${pattern}`
  })
  return sql.join(checks, sql` and `)
}
