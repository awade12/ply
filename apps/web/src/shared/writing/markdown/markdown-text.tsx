import { useCallback } from 'react'
import { drawMarkdown } from './convert-markdown.ts'

export function MarkdownText({ text, className = '' }: { text: string; className?: string }) {
  const draw = useCallback(
    (box: HTMLDivElement | null) => box?.replaceChildren(...drawMarkdown(text)),
    [text],
  )
  return <div ref={draw} className={`prose wrap-anywhere ${className}`} />
}
