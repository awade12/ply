import { hasEveryWord } from '../../quick-menu/list/match-text.tsx'
import { guidePages, showText } from '../content/guide.ts'
import { listSections } from '../content/split-page.ts'

const mostResults = 12

const places = guidePages.flatMap((page) => [
  { page: page.name, title: page.title, words: page.intro, section: undefined, from: page.part },
  ...listSections(showText(page.text)).map(({ id, title, words }) => ({
    page: page.name,
    title,
    words,
    section: id,
    from: page.title,
  })),
])

export type GuidePlace = (typeof places)[number]

export function findInGuide(words: string) {
  if (!words) return places.filter(({ section }) => !section)
  const byTitle = places.filter(({ title }) => hasEveryWord(title, words))
  const byText = places.filter(
    (place) =>
      !byTitle.includes(place) &&
      hasEveryWord(`${place.from} ${place.title} ${place.words}`, words),
  )
  return [...byTitle, ...byText].slice(0, mostResults)
}
