import { marked } from 'marked'

const signs: Record<string, string> = {
  '&lt;': '<',
  '&gt;': '>',
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' ',
}

export const showSigns = (text: string) =>
  text.replace(/&(?:lt|gt|amp|quot|#39|nbsp);/g, (sign) => signs[sign] ?? sign)

export const readMarkdown = (text: string) => marked.lexer(text, { gfm: true, breaks: true })
