export const splitWords = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean)

export function hasEveryWord(text: string, words: string) {
  const lowered = text.toLowerCase()
  return splitWords(words).every((word) => lowered.includes(word))
}

export function startsEveryWord(text: string, words: string) {
  const names = splitWords(text)
  return splitWords(words).every((word) => names.some((name) => name.startsWith(word)))
}

export function MatchedText({ text, words }: { text: string; words: string }) {
  const parts = splitWords(words).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (parts.length === 0) return text
  let place = 0
  return text.split(new RegExp(`(${parts.join('|')})`, 'gi')).map((part, index) => {
    const key = place
    place += part.length + 1
    return index % 2 === 1 ? (
      <mark key={key} className="bg-transparent font-semibold text-ink">
        {part}
      </mark>
    ) : (
      <span key={key} className="text-ink-soft">
        {part}
      </span>
    )
  })
}
