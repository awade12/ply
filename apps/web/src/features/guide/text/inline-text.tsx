import { Link } from '@tanstack/react-router'
import type { Token, Tokens } from 'marked'
import { isKind } from '../content/split-page.ts'

const linkLook = 'text-ink underline decoration-ink-muted underline-offset-4 hover:decoration-ink'

function TextLink({ link }: { link: Tokens.Link }) {
  const [path = '', hash] = link.href.split('#')
  const words = <InlineText tokens={link.tokens} />
  if (!path.startsWith('/docs/')) {
    return (
      <a href={link.href} target="_blank" rel="noreferrer" className={linkLook}>
        {words}
      </a>
    )
  }
  const page = path.replace('/docs/', '')
  return (
    <Link to="/docs/$page" params={{ page }} hash={hash} className={linkLook}>
      {words}
    </Link>
  )
}

function InlinePart({ token }: { token: Token }) {
  if (isKind<Tokens.Strong>(token, 'strong')) {
    return (
      <strong className="font-semibold text-ink">
        <InlineText tokens={token.tokens} />
      </strong>
    )
  }
  if (isKind<Tokens.Codespan>(token, 'codespan')) {
    return (
      <code className="rounded-[5px] bg-chip px-1.5 py-0.5 font-mono text-[0.86em] text-ink">
        {token.text}
      </code>
    )
  }
  if (isKind<Tokens.Link>(token, 'link')) return <TextLink link={token} />
  if ('tokens' in token && token.tokens) return <InlineText tokens={token.tokens} />
  return 'text' in token ? token.text : token.raw
}

export function InlineText({ tokens }: { tokens: Token[] }) {
  let place = 0
  return tokens.map((token) => {
    const key = place
    place += token.raw.length
    return <InlinePart key={key} token={token} />
  })
}
