import type { Token, Tokens } from 'marked'
import { useMemo } from 'react'
import { ScrollView, View } from 'react-native'
import { Icon } from '../mark/icon.tsx'
import { Picture } from '../picture/picture.tsx'
import { Words } from '../text/words.tsx'
import { InlineText } from './inline-text.tsx'
import { readMarkdown, showSigns } from './read-markdown.ts'

const imagePath = /^\/api\/images\/[0-9a-f-]{36}$/
const usualRatio = 4 / 3

type Reading = { tone: string }

function readRatio(title?: string | null) {
  const [, width, height] = title?.match(/^(\d+)x(\d+)$/) ?? []
  return width && height ? Number(width) / Number(height) : usualRatio
}

function ListItem({
  item,
  sign,
  reading,
}: {
  item: Tokens.ListItem
  sign: string
  reading: Reading
}) {
  const isDone = Boolean(item.checked)
  const blocks = item.tokens.filter(({ type }) => type !== 'checkbox')
  const inside = isDone
    ? { ...reading, tone: `${reading.tone} text-ink-muted line-through` }
    : reading
  return (
    <View className="flex-row gap-3">
      {!item.task ? (
        <Words className={`min-w-4 ${reading.tone}`}>{sign}</Words>
      ) : (
        <View
          accessible
          accessibilityLabel={showSigns(item.text)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isDone }}
          className={`mt-0.5 size-5.5 items-center justify-center rounded-md border-[1.5px] ${isDone ? 'border-accent bg-accent' : 'border-quiet'}`}
        >
          {isDone && <Icon name="check" weight={1.8} className="size-4 text-accent-ink" />}
        </View>
      )}
      <View className="flex-1 gap-2">
        <Blocks blocks={blocks} reading={inside} />
      </View>
    </View>
  )
}

function Block({ token, reading }: { token: Token; reading: Reading }) {
  const { tone } = reading
  switch (token.type) {
    case 'heading':
      return (
        <Words
          accessibilityRole="header"
          className="pt-2 text-[19px] leading-[26px] font-semibold text-ink"
        >
          <InlineText tokens={token.tokens ?? []} />
        </Words>
      )
    case 'list':
      return (
        <View className="gap-2.5">
          {token.items.map((item: Tokens.ListItem, index: number) => (
            <ListItem
              key={`${index}-${item.raw}`}
              item={item}
              sign={token.ordered ? `${Number(token.start || 1) + index}.` : '•'}
              reading={reading}
            />
          ))}
        </View>
      )
    case 'code':
      return (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="rounded-xl bg-raised"
          contentContainerClassName="p-3.5"
        >
          <Words className="font-mono! text-sm leading-5 text-ink-soft">
            {showSigns(token.text)}
          </Words>
        </ScrollView>
      )
    case 'blockquote':
      return (
        <View className="gap-2.5 border-l-2 border-line-strong pl-3.5">
          <Blocks blocks={token.tokens ?? []} reading={reading} />
        </View>
      )
    case 'table':
      return (
        <View className="gap-1.5">
          {[token.header, ...token.rows].map((row: Tokens.TableCell[], index: number) => (
            <Words
              key={`${index}-${row.length}`}
              className={`${tone} ${index === 0 ? 'font-semibold' : ''}`}
            >
              {row.map(({ text }) => showSigns(text)).join('  ·  ')}
            </Words>
          ))}
        </View>
      )
    case 'space':
    case 'hr':
      return null
    default: {
      const [only, ...others] = token.type === 'paragraph' ? (token.tokens ?? []) : []
      if (only?.type === 'image' && others.length === 0 && imagePath.test(only.href)) {
        return (
          <Picture
            path={only.href}
            label={only.text}
            ratio={readRatio(only.title)}
            className="w-full rounded-2xl bg-raised"
          />
        )
      }
      return (
        <Words selectable className={tone}>
          {'tokens' in token && token.tokens ? (
            <InlineText tokens={token.tokens} />
          ) : (
            showSigns('text' in token ? token.text : token.raw)
          )}
        </Words>
      )
    }
  }
}

function Blocks({ blocks, reading }: { blocks: Token[]; reading: Reading }) {
  return blocks.map((token, index) => (
    <Block key={`${index}-${token.raw}`} token={token} reading={reading} />
  ))
}

type MarkdownProps = { text: string; tone: string }

export function Markdown({ text, tone }: MarkdownProps) {
  const blocks = useMemo(() => readMarkdown(text), [text])
  return (
    <View className="gap-3">
      <Blocks blocks={blocks} reading={{ tone }} />
    </View>
  )
}
