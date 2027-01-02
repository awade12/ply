import type { Token } from 'marked'
import { Text } from 'react-native'
import { useWork } from '../data/work.tsx'
import { openLink } from './open-link.ts'
import { showSigns } from './read-markdown.ts'

const looks: Record<string, string> = {
  strong: 'font-semibold',
  em: 'italic',
  del: 'line-through',
}

export function InlineText({ tokens }: { tokens: Token[] }) {
  const { session } = useWork()
  return tokens.map((token, index) => {
    const key = `${index}-${token.type}`
    const inner = 'tokens' in token && token.tokens ? <InlineText tokens={token.tokens} /> : null
    if (token.type === 'br') return '\n'
    if (token.type === 'codespan') {
      return (
        <Text key={key} className="font-mono text-[0.9em] text-ink">
          {showSigns(token.text)}
        </Text>
      )
    }
    if (token.type === 'link') {
      const isPerson = token.href.startsWith('person:')
      return (
        <Text
          key={key}
          accessibilityRole={isPerson ? undefined : 'link'}
          onPress={isPerson ? undefined : () => openLink(token.href, session.address)}
          className={isPerson ? 'font-medium text-ink' : 'text-ink underline'}
        >
          {inner}
        </Text>
      )
    }
    const look = looks[token.type]
    if (look) {
      return (
        <Text key={key} className={look}>
          {inner}
        </Text>
      )
    }
    return inner ?? showSigns('text' in token ? token.text : token.raw)
  })
}
