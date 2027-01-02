import { Text } from 'react-native'
import type { Run } from '../../rows/row-text.ts'

const looks: Record<string, string> = {
  bold: 'font-semibold',
  italic: 'italic',
  strike: 'line-through',
  underline: 'underline',
  code: 'font-mono text-[0.9em]',
  link: 'text-ink underline',
  personMention: 'font-medium text-ink',
}

type RowWordsProps = { runs: Run[]; onOpen?: (address: string) => void }

export function RowWords({ runs, onOpen }: RowWordsProps) {
  let place = 0
  return runs.map(({ text, marks }) => {
    const key = place
    place += text.length
    if (marks.length === 0) return text
    const address = marks.find(({ type }) => type === 'link')?.attrs?.href
    const canOpen = onOpen && typeof address === 'string'
    return (
      <Text
        key={key}
        accessibilityRole={canOpen ? 'link' : undefined}
        onPress={canOpen ? () => onOpen(address) : undefined}
        className={marks.map(({ type }) => looks[type] ?? '').join(' ')}
      >
        {text}
      </Text>
    )
  })
}
