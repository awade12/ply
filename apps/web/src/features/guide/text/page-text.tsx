import type { Token, Tokens } from 'marked'
import { isKind, makeId, readBlocks } from '../content/split-page.ts'
import { CodeBlock } from './code-block.tsx'
import { ExampleMove } from './example-move.tsx'
import { InlineText } from './inline-text.tsx'

const bodyText = 'max-w-[760px] text-base leading-[26px] font-normal text-ink-soft'

function Table({ table }: { table: Tokens.Table }) {
  return (
    <div className="mt-5 overflow-x-auto">
      <table className="w-full text-left align-top text-[15px] leading-6">
        <thead>
          <tr className="text-ui text-ink-muted">
            {table.header.map((cell) => (
              <th key={cell.text} className="pr-6 pb-2 font-normal">
                <InlineText tokens={cell.tokens} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row[0]?.text} className="align-top">
              {row.map((cell, index) => (
                <td
                  key={table.header[index]?.text}
                  className={`py-2 pr-6 font-normal ${index === 0 ? 'text-ink sm:whitespace-nowrap' : 'min-w-40 text-ink-soft'}`}
                >
                  <InlineText tokens={cell.tokens} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function List({ list }: { list: Tokens.List }) {
  const Tag = list.ordered ? 'ol' : 'ul'
  return (
    <Tag
      start={list.ordered ? Number(list.start) : undefined}
      className={`mt-4 flex flex-col gap-2 pl-5 marker:text-ink-muted ${bodyText} ${list.ordered ? 'list-decimal' : 'list-disc'}`}
    >
      {list.items.map((item) => (
        <li key={item.raw} className="pl-1.5">
          <InlineText tokens={item.tokens} />
        </li>
      ))}
    </Tag>
  )
}

function Block({ token }: { token: Token }) {
  if (isKind<Tokens.Heading>(token, 'heading')) {
    return (
      <h2
        id={makeId(token.text)}
        className="mt-14 scroll-mt-10 font-display text-[28px] leading-[34px] font-medium tracking-tight"
      >
        <InlineText tokens={token.tokens} />
      </h2>
    )
  }
  if (isKind<Tokens.Paragraph>(token, 'paragraph')) {
    return (
      <p className={`mt-4 ${bodyText}`}>
        <InlineText tokens={token.tokens} />
      </p>
    )
  }
  if (isKind<Tokens.Code>(token, 'code')) return <CodeBlock text={token.text} />
  if (isKind<Tokens.Table>(token, 'table')) return <Table table={token} />
  if (isKind<Tokens.List>(token, 'list')) return <List list={token} />
  if (token.raw.includes('example-move')) return <ExampleMove />
  return null
}

export function PageText({ text }: { text: string }) {
  let place = 0
  return readBlocks(text).map((token) => {
    const key = place
    place += token.raw.length
    return <Block key={key} token={token} />
  })
}
