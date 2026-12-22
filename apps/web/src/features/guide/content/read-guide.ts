// The pages are the Markdown files in the docs folder. They link to each other as files, so they
// work on GitHub too, and every address in them is an example that gets swapped for the real one.
const exampleAddress = 'https://ply.example.com'
const fileLink = /\]\((?:[a-z.-]+\/)*([a-z-]+)\.md(#[a-z0-9-]+)?\)/g

export type GuidePart = { title: string; folder: string; pages: string[] }

export type GuidePage = { name: string; part: string; title: string; intro: string; text: string }

const showLinkText = (line: string) => line.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')

export function readGuide(
  parts: GuidePart[],
  readFile: (path: string) => string | undefined,
): GuidePage[] {
  return parts.flatMap(({ title: part, folder, pages }) =>
    pages.map((name) => {
      const text = readFile(`${folder}/${name}.md`)
      if (!text) throw new Error(`docs/contents.json lists ${name}, but there is no such file`)
      const [heading = '', intro = ''] = text.split('\n\n')
      return { name, part, title: heading.replace('# ', ''), intro: showLinkText(intro), text }
    }),
  )
}

export const swapAddress = (text: string, address: string) =>
  text.replaceAll(exampleAddress, address)

export const pointLinks = (text: string, ending = '') =>
  text.replace(fileLink, (_link, name: string, place = '') => `](/docs/${name}${ending}${place})`)

export function writeForAgents({ text }: GuidePage, address = exampleAddress) {
  const words = text.replace(/<!--.*?-->\n*/g, '')
  const linked = pointLinks(words, '.md').replaceAll('](/', `](${address}/`)
  return swapAddress(linked, address)
}

export function listForAgents(pages: GuidePage[]) {
  const parts = [...new Set(pages.map(({ part }) => part))]
  const lists = parts.map((part) => {
    const lines = pages
      .filter((page) => page.part === part)
      .map(({ name, title, intro }) => `- [${title}](${exampleAddress}/docs/${name}.md): ${intro}`)
    return `## ${part}\n\n${lines.join('\n')}`
  })
  return `# Ply\n\n> ${pages[0]?.intro}\n\n${lists.join('\n\n')}\n`
}
