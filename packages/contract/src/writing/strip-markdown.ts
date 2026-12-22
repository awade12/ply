// A quick plain version of Markdown for short previews, without loading the editor.
export const stripMarkdown = (text: string) =>
  text
    .replace(/^!\[([^\]\n]*)\]\([^)\n]*\)[ \t]*$/gm, '$1')
    .replace(/^```.*$/gm, '')
    .replace(/^\s*(?:#{1,6}|>|[-+*]|\d+[.)])\s+(?:\[[ x]\]\s+)?/gm, '')
    .replace(/(?<!\\)\[([^\]\n]+)\]\([^)\n]*\)/g, '$1')
    .replace(/(?<!\\)(\*\*|~~|[*_`])(?=\S)(.+?)(?<![\\\s])\1/g, '$2')
    .replace(/\\([!-/:-@[-`{-~])/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim()
